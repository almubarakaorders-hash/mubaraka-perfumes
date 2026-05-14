import express from 'express';
import cors from 'cors';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import Stripe from 'stripe';

console.log('Starting server.ts script...');

dotenv.config();

// Lazy initialization of Stripe
let stripe: Stripe | null = null;
const getStripe = () => {
  if (!stripe) {
    const key = process.env.STRIPE_SECRET_KEY || 'your_stripe_secret_key_here';
    stripe = new Stripe(key);
  }
  return stripe;
};

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // Log all requests
  app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
  });

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ 
      status: 'ok', 
      environment: process.env.NODE_ENV || 'development',
      timestamp: new Date().toISOString() 
    });
  });

  // Stripe Checkout Session
  app.post('/api/create-checkout-session', async (req, res) => {
    console.log('Received request for Stripe session:', req.body);
    try {
      const { items, shippingDetails, total, shippingCost, taxes, discountAmount } = req.body;
      
      if (!items || !shippingDetails) {
        return res.status(400).json({ error: 'Missing items or shipping details' });
      }

      const stripeClient = getStripe();

      // Create line items for products
      const line_items = items.map((item: any) => {
        // Ensure image URL is absolute for Stripe
        let imageUrl = item.image;
        if (imageUrl && imageUrl.startsWith('/')) {
          const host = req.headers.host || 'localhost:3000';
          const protocol = req.headers['x-forwarded-proto'] || 'http';
          imageUrl = `${protocol}://${host}${imageUrl}`;
        }

        return {
          price_data: {
            currency: 'aed',
            product_data: {
              name: `MB ${item.name}`,
              description: `${item.selectedVariant.type} - ${item.selectedVariant.size}`,
              images: imageUrl ? [imageUrl] : [],
            },
            unit_amount: Math.round(item.selectedVariant.price * 100),
          },
          quantity: item.quantity,
        };
      });

      // Add Shipping & Taxes as a line item if applicable
      const shippingAndTaxes = (shippingCost || 0) + (taxes || 0);
      if (shippingAndTaxes > 0) {
        line_items.push({
          price_data: {
            currency: 'aed',
            product_data: {
              name: 'Shipping & Taxes',
            },
            unit_amount: Math.round(shippingAndTaxes * 100),
          },
          quantity: 1,
        });
      }

      // Handle discounts via Stripe coupons
      let discounts = [];
      if (discountAmount > 0) {
        try {
          const coupon = await stripeClient.coupons.create({
            amount_off: Math.round(discountAmount * 100),
            currency: 'aed',
            duration: 'once',
            name: 'Privilege Reward Discount',
          });
          discounts.push({ coupon: coupon.id });
        } catch (couponError) {
          console.error('Error creating Stripe coupon:', couponError);
          // Fallback: If coupon fails, we could subtract from the shipping line item if possible
          // or just proceed without it and log the error.
        }
      }

      const host = req.headers.host || 'localhost:3000';
      const protocol = req.headers['x-forwarded-proto'] || 'http';
      const origin = `${protocol}://${host}`;

      const session = await stripeClient.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items,
        discounts,
        mode: 'payment',
        success_url: `${origin}?view=checkout&status=success&orderId=${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
        cancel_url: `${origin}?view=checkout`,
        customer_email: shippingDetails.email,
        metadata: {
          shipping_address: shippingDetails.address,
          shipping_city: shippingDetails.city,
          shipping_phone: shippingDetails.phone,
          total_aed: total.toString()
        }
      });

      res.json({ id: session.id, url: session.url });
    } catch (error: any) {
      console.error('Stripe Session Error:', error);
      res.status(500).json({ 
        error: error.message,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined 
      });
    }
  });

  // Global Error Handler for API
  app.use('/api', (err: any, req: any, res: any, next: any) => {
    console.error('API Error:', err);
    res.status(err.status || 500).json({
      error: err.message || 'Internal Server Error',
    });
  });

  // SEO: Sitemap
  app.get('/sitemap.xml', (req, res) => {
    res.header('Content-Type', 'application/xml');
    res.send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://almubaraka.com/</loc><priority>1.0</priority></url>
  <url><loc>https://almubaraka.com/collections</loc><priority>0.8</priority></url>
  <url><loc>https://almubaraka.com/about</loc><priority>0.5</priority></url>
</urlset>`);
  });

  // SEO: Robots.txt
  app.get('/robots.txt', (req, res) => {
    res.type('text/plain');
    res.send("User-agent: *\nAllow: /\nSitemap: https://almubaraka.com/sitemap.xml");
  });

  // API Route: Notify Order (Simulated Email)
  app.post('/api/notify-order', async (req, res) => {
    const orderData = req.body;
    const recipientEmail = 'almubarakaorders@gmail.com';

    console.log('--- NEW ORDER RECEIVED ---');
    console.log(`Order ID: ${orderData.orderId}`);
    console.log(`Customer: ${orderData.shippingDetails.firstName} ${orderData.shippingDetails.lastName}`);
    console.log(`Email: ${orderData.shippingDetails.email}`);
    console.log(`Address: ${orderData.shippingDetails.address}, ${orderData.shippingDetails.city}, ${orderData.shippingDetails.state} ${orderData.shippingDetails.zip}`);
    console.log(`Payment: ${orderData.paymentMethod}`);
    console.log('Items:', JSON.stringify(orderData.items, null, 2));
    console.log(`Total: ${orderData.total}`);
    console.log(`NOTIFYING: ${recipientEmail}`);
    console.log('---------------------------');

    // Attempt to send real email if SMTP credentials provided
    if (process.env.SMTP_USER && process.env.SMTP_PASS) {
      try {
        const transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          },
        });

        const mailOptions = {
          from: `"Al Mubaraka Orders" <${process.env.SMTP_USER}>`,
          to: recipientEmail,
          subject: `New Order Received - #${orderData.orderId}`,
          html: `
            <!DOCTYPE html>
            <html>
            <head>
              <style>
                body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #ffffff; color: #1a1a1a; margin: 0; padding: 0; }
                .container { max-width: 600px; margin: 40px auto; background: #ffffff; border: 1px solid #e5e5e5; border-radius: 12px; overflow: hidden; }
                .header { background-color: #7C0A02; color: #ffffff; padding: 40px 20px; text-align: center; }
                .header h1 { font-family: 'Georgia', serif; font-size: 24px; margin: 0; text-transform: uppercase; letter-spacing: 0.3em; }
                .content { padding: 40px; }
                .order-meta { margin-bottom: 30px; border-bottom: 1px solid #f0f0f0; padding-bottom: 20px; }
                .order-meta p { font-size: 10px; color: #888; text-transform: uppercase; letter-spacing: 0.1em; margin: 4px 0; }
                .item-table { width: 100%; border-collapse: collapse; }
                .item-td { padding: 15px 0; border-bottom: 1px solid #f9f9f9; vertical-align: middle; }
                .item-img { width: 60px; height: 60px; border-radius: 8px; object-fit: cover; border: 1px solid #eee; }
                .item-name { font-size: 14px; font-weight: bold; margin: 0; text-transform: uppercase; line-height: 1.2; }
                .item-variant { font-size: 11px; color: #666; margin: 4px 0; line-height: 1.4; }
                .item-price { font-size: 13px; font-weight: bold; text-align: right; white-space: nowrap; }
                .summary-table { width: 100%; margin-top: 30px; background: #fdfdfd; padding: 20px; border-radius: 12px; border-collapse: collapse; }
                .summary-td { padding: 8px 0; font-size: 13px; }
                .summary-label { color: #888; text-transform: uppercase; letter-spacing: 0.05em; font-size: 11px; font-weight: bold; }
                .summary-value { text-align: right; font-weight: bold; }
                .summary-total-row { border-top: 1px solid #eee; }
                .summary-total-td { padding-top: 20px; margin-top: 15px; font-size: 20px; font-weight: bold; color: #7C0A02; font-family: 'Georgia', serif; }
                .shipping { margin-top: 40px; }
                .shipping h3 { font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em; color: #999; margin-bottom: 15px; }
                .address-p { font-size: 13px; line-height: 1.6; color: #444; margin: 0; }
                .footer { padding: 30px; text-align: center; font-size: 11px; color: #bbb; background: #fcfcfc; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                  <h1>Al Mubaraka</h1>
                </div>
                <div class="content">
                  <div class="order-meta">
                    <p>New Order Received</p>
                    <p style="font-weight: bold; color: #1a1a1a; font-size: 14px;">Order ID: #${orderData.orderId}</p>
                    <p>Date: ${new Date().toLocaleDateString('en-AE', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                  </div>

                  <table class="item-table">
                    ${orderData.items.map((item: any) => `
                      <tr>
                        <td class="item-td" style="width: 80px;">
                          <img src="${item.image}" alt="${item.name}" class="item-img" />
                        </td>
                        <td class="item-td">
                          <p class="item-name">${item.name}</p>
                          <p class="item-variant">${item.selectedVariant.type} · ${item.selectedVariant.size}</p>
                          <p class="item-variant">Quantity: ${item.quantity}</p>
                        </td>
                        <td class="item-td item-price">
                          AED ${item.selectedVariant.price * item.quantity}
                        </td>
                      </tr>
                    `).join('')}
                  </table>

                  <table class="summary-table">
                    <tr>
                      <td class="summary-td summary-label">Selection Subtotal</td>
                      <td class="summary-td summary-value">AED ${orderData.total - (orderData.total >= 150 ? 0 : 25)}</td>
                    </tr>
                    <tr>
                      <td class="summary-td summary-label">Shipping & Delivery</td>
                      <td class="summary-td summary-value" style="color: ${orderData.total >= 150 ? '#7C0A02' : '#1a1a1a'}">
                        ${orderData.total >= 150 ? 'Complimentary' : 'AED 25'}
                      </td>
                    </tr>
                    <tr class="summary-total-row">
                      <td class="summary-td summary-total-td" style="text-transform: uppercase; letter-spacing: 0.1em;">Final Total</td>
                      <td class="summary-td summary-total-td summary-value" style="font-size: 24px;">AED ${orderData.total}</td>
                    </tr>
                  </table>

                  <div class="shipping">
                    <h3>Delivery Destination</h3>
                    <p class="address-p">
                      <strong>${orderData.shippingDetails.firstName} ${orderData.shippingDetails.lastName}</strong><br>
                      ${orderData.shippingDetails.address}<br>
                      ${orderData.shippingDetails.city}, ${orderData.shippingDetails.state} ${orderData.shippingDetails.zip}<br>
                      Phone: ${orderData.shippingDetails.phone}<br>
                      Email: ${orderData.shippingDetails.email}
                    </p>
                    <p style="margin-top: 20px; font-size: 11px; color: #7C0A02; font-weight: bold; text-transform: uppercase;">
                      Payment Method: Cash on Delivery
                    </p>
                  </div>
                </div>
                <div class="footer">
                  © ${new Date().getFullYear()} Al Mubaraka Maison de Parfum. All rights reserved.
                </div>
              </div>
            </body>
            </html>
          `,
        };

        await transporter.sendMail(mailOptions);
        console.log('Real email sent successfully to almubarakaorders@gmail.com');
      } catch (err: any) {
        console.error('--- SMTP NOTIFICATION ERROR ---');
        console.error('The order was saved, but the email notification failed.');
        console.error('Reason:', err.message);
        if (err.message.includes('535-5.7.8')) {
          console.error('FIX: You need to use a "Google App Password" instead of your regular password.');
        }
        console.error('--------------------------------');
      }
    } else {
      console.log('SMTP credentials not found. Email notification logged to console only.');
    }

    res.json({ status: 'ok', message: 'Notification processed' });
  });

  // Vite middleware
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // In production, serve the dist folder
    // When running from dist/server.cjs, process.cwd() should be the root
    const distPath = path.join(process.cwd(), 'dist');
    console.log(`Serving static files from: ${distPath}`);
    
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      const indexPath = path.join(distPath, 'index.html');
      res.sendFile(indexPath);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is LIVE on port ${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/api/health`);
  });
}

console.log('Environment:', process.env.NODE_ENV || 'development');
startServer().catch(err => {
  console.error("Critical error during server startup:", err);
  process.exit(1);
});
