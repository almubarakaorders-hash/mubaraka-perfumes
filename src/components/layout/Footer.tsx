import { Instagram, Facebook, Twitter } from 'lucide-react';
import { View } from '../../types';

interface FooterProps {
  navigateTo: (view: View) => void;
}

export function Footer({ navigateTo }: FooterProps) {
  return (
    <footer className="bg-cream border-t border-gray-100 pt-24 pb-12">
      <div className="max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
          <div className="col-span-1 md:col-span-1">
            <h3 className="text-lg font-sans font-light mb-6 tracking-[0.4em] uppercase">AL MUBARAKA</h3>
            <p className="text-gray-400 text-[11px] md:text-sm font-sans font-light leading-relaxed">
              Premium fragrances inspired by tradition, crafted for the modern world.
            </p>
          </div>
          <div>
            <h4 className="text-[11px] md:text-[12px] font-sans font-normal uppercase tracking-[0.2em] mb-6">Shop</h4>
            <ul className="space-y-4 text-[10px] md:text-[11px] font-sans font-light text-gray-500">
              <li><button onClick={() => navigateTo('collections')} className="hover:text-black uppercase tracking-tight">All Collections</button></li>
              <li><button onClick={() => navigateTo('collections')} className="hover:text-black uppercase tracking-tight">Best Sellers</button></li>
              <li><button onClick={() => navigateTo('collections')} className="hover:text-black uppercase tracking-tight">New Arrivals</button></li>
              <li><button onClick={() => navigateTo('collections')} className="hover:text-black uppercase tracking-tight">Gift Sets</button></li>
            </ul>
          </div>
          <div>
            <h4 className="text-[11px] md:text-[12px] font-sans font-normal uppercase tracking-[0.2em] mb-6">Support</h4>
            <ul className="space-y-4 text-[10px] md:text-[11px] font-sans font-light text-gray-500">
              <li><button onClick={() => navigateTo('shipping')} className="hover:text-black uppercase tracking-tight">Shipping Policy</button></li>
              <li><button onClick={() => navigateTo('returns')} className="hover:text-black uppercase tracking-tight">Returns & Exchanges</button></li>
              <li><button onClick={() => navigateTo('faq')} className="hover:text-black uppercase tracking-tight">FAQ</button></li>
              <li><button onClick={() => navigateTo('contact')} className="hover:text-black uppercase tracking-tight">Contact Us</button></li>
            </ul>
          </div>
          <div>
            <h4 className="text-[11px] md:text-[12px] font-sans font-normal uppercase tracking-[0.2em] mb-6">Connect</h4>
            <div className="flex gap-4 mb-6">
              <button className="p-2 bg-cream/50 rounded-full hover:bg-mahogany/10 hover:text-mahogany transition-all"><Instagram size={20} /></button>
              <button className="p-2 bg-cream/50 rounded-full hover:bg-mahogany/10 hover:text-mahogany transition-all"><Facebook size={20} /></button>
              <button className="p-2 bg-cream/50 rounded-full hover:bg-mahogany/10 hover:text-mahogany transition-all"><Twitter size={20} /></button>
            </div>
            <p className="text-xs text-gray-400">© 2026 Al Mubaraka Perfumes. All rights reserved.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
