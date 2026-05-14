import { ShoppingBag, X, Minus, Plus, Trash2, Gift, ArrowRight, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { CartItem, View, SelectedVariant } from '../../types';
import { OptimizedImage } from '../ui/OptimizedImage';
import { useState } from 'react';

interface CartDrawerProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  cart: CartItem[];
  updateQuantity: (id: string, variant: SelectedVariant, delta: number) => void;
  removeFromCart: (id: string, variant: SelectedVariant) => void;
  formatPrice: (price: number) => string;
  cartTotal: number;
  navigateTo: (view: View) => void;
}

export function CartDrawer({
  isOpen,
  setIsOpen,
  cart,
  updateQuantity,
  removeFromCart,
  formatPrice,
  cartTotal,
  navigateTo
}: CartDrawerProps) {
  const [addGiftWrapping, setAddGiftWrapping] = useState(false);
  const FREE_SHIPPING_THRESHOLD = 150;
  const GIFT_WRAPPING_PRICE = 5;

  const totalWithExtras = cartTotal + (addGiftWrapping ? GIFT_WRAPPING_PRICE : 0);
  const shippingProgress = Math.min(100, (cartTotal / FREE_SHIPPING_THRESHOLD) * 100);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 z-[70] bg-black/30 backdrop-blur-[1px]"
          />
          <motion.div 
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300, mass: 0.8 }}
            className="fixed top-0 right-0 bottom-0 z-[80] w-full max-w-md bg-white flex flex-col border-l border-gray-100"
          >
            {/* Drawer Header */}
            <div className="p-8 pb-6 flex items-center justify-between">
              <div className="flex flex-col">
                  <h2 className="text-[16px] md:text-[18px] font-sans font-bold uppercase tracking-[0.1em] text-black">Your Selection</h2>
                  <p className="text-[10px] font-sans font-normal uppercase tracking-widest text-[#B49960] mt-1">Curated Fragrance Journey</p>
              </div>
              <button 
                onClick={() => setIsOpen(false)} 
                className="p-1 text-black hover:opacity-50 transition-opacity"
              >
                <X size={20} strokeWidth={1} />
              </button>
            </div>

            {/* Drawer Content */}
            <div className="flex-1 overflow-y-auto px-8 space-y-6 custom-scrollbar text-black">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center">
                  <ShoppingBag size={32} className="text-gray-100 mb-6 stroke-[1]" />
                  <p className="text-[12px] font-sans uppercase tracking-[0.1em] mb-8 text-gray-400">Your selection is currently empty</p>
                  <button 
                    onClick={() => { setIsOpen(false); navigateTo('collections'); }}
                    className="text-[11px] font-bold uppercase tracking-[0.1em] text-black border-b border-black pb-1 hover:text-[#B49960] hover:border-[#B49960] transition-colors"
                  >
                    Explore the Collection
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                    <div className="divide-y divide-gray-100 border-t border-gray-100">
                        {cart.map((item, idx) => (
                            <motion.div 
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: idx * 0.05 }}
                                key={`${item.id}-${item.selectedVariant.type}-${item.selectedVariant.size}`} 
                                className="py-6 flex gap-6"
                            >
                                <div className="w-20 h-24 bg-gray-50 flex-shrink-0 relative overflow-hidden group border border-gray-100">
                                    <OptimizedImage 
                                      src={item.image} 
                                      alt={"MB " + item.name} 
                                      aspectRatio="h-full"
                                      referrerPolicy="no-referrer" 
                                    />
                                </div>
                                <div className="flex-1 flex flex-col justify-between py-1">
                                    <div>
                                        <div className="flex justify-between items-start mb-0.5">
                                            <h3 className="text-[12px] font-sans font-bold tracking-tight uppercase text-black">MB {item.name.toLowerCase()}</h3>
                                            <button 
                                                onClick={() => removeFromCart(item.id, item.selectedVariant)}
                                                className="text-gray-300 hover:text-black transition-colors"
                                            >
                                                <X size={16} strokeWidth={1} />
                                            </button>
                                        </div>
                                        <p className="text-[10px] text-[#B49960] uppercase tracking-wide font-medium">
                                            {item.selectedVariant.type === 'Molecule' ? 'Perfumery' : item.selectedVariant.type} · {item.selectedVariant.size}
                                        </p>
                                    </div>
                                    <div className="flex items-center justify-between mt-4">
                                        <div className="flex items-center border border-gray-100 px-2.5 py-1 rounded-sm bg-gray-50/50">
                                            <button 
                                                onClick={() => updateQuantity(item.id, item.selectedVariant, -1)} 
                                                className="p-1 text-gray-400 hover:text-black transition-colors"
                                            >
                                                <Minus size={12} />
                                            </button>
                                            <span className="w-8 text-center text-[12px] font-sans font-medium">{item.quantity}</span>
                                            <button 
                                                onClick={() => updateQuantity(item.id, item.selectedVariant, 1)} 
                                                className="p-1 text-gray-400 hover:text-black transition-colors"
                                            >
                                                <Plus size={12} />
                                            </button>
                                        </div>
                                        <p className="text-[12px] font-bold tracking-tight text-black">{formatPrice(item.selectedVariant.price * item.quantity)}</p>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>

                    {/* Drawer Upsell - Gift wrapping */}
                    <div 
                        className="border-y border-gray-100 py-6 cursor-pointer group"
                        onClick={() => setAddGiftWrapping(!addGiftWrapping)}
                    >
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <Gift size={16} className={addGiftWrapping ? 'text-[#B49960]' : 'text-gray-300'} />
                                <div>
                                    <h4 className="text-[11px] font-bold uppercase tracking-widest text-black">Gift Wrapping</h4>
                                    <p className="text-[10px] text-gray-400 mt-1 uppercase tracking-normal font-normal">Enhance your presentation (+{formatPrice(GIFT_WRAPPING_PRICE)})</p>
                                </div>
                            </div>
                            <div className={`w-4 h-4 border rounded-sm  ${addGiftWrapping ? 'bg-black border-black' : 'border-gray-200'} transition-colors duration-300 flex items-center justify-center`}>
                               {addGiftWrapping && <Check size={10} className="text-white" />}
                            </div>
                        </div>
                    </div>
                </div>
              )}
            </div>

            {/* Drawer Footer */}
            {cart.length > 0 && (
              <div className="p-8 space-y-6 pt-6 bg-gray-50/30">
                {/* Shipping Progress */}
                <div className="space-y-3">
                    <div className="flex justify-between items-center text-[10px] font-medium uppercase tracking-wide">
                        <span className="text-gray-500">
                          {cartTotal >= FREE_SHIPPING_THRESHOLD 
                            ? "Free Delivery Applied" 
                            : `Free delivery at ${formatPrice(FREE_SHIPPING_THRESHOLD)}`}
                        </span>
                        <span className="text-[#B49960]">
                            {cartTotal >= FREE_SHIPPING_THRESHOLD ? 'DONE' : `${Math.round(shippingProgress)}%`}
                        </span>
                    </div>
                    <div className="h-[2px] bg-gray-100 w-full overflow-hidden rounded-full">
                        <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${shippingProgress}%` }}
                            transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1] }}
                            className="h-full bg-[#B49960]"
                        />
                    </div>
                </div>

                <div className="space-y-3 border-b border-gray-100 pb-6">
                    <div className="flex justify-between text-black text-[12px] uppercase font-normal tracking-tight">
                        <span className="text-gray-400">Subtotal</span>
                        <span className="text-black font-medium">{formatPrice(cartTotal)}</span>
                    </div>
                    {addGiftWrapping && (
                        <div className="flex justify-between text-black text-[12px] uppercase font-normal tracking-tight">
                            <span className="text-gray-400">Wrapping</span>
                            <span className="text-black font-medium">{formatPrice(GIFT_WRAPPING_PRICE)}</span>
                        </div>
                    )}
                    <div className="flex justify-between text-[16px] font-sans font-bold pt-4 text-black uppercase tracking-tight">
                        <span>Total Sum</span>
                        <span className="text-[#B49960]">{formatPrice(totalWithExtras)}</span>
                    </div>
                </div>

                <div className="space-y-4">
                    <button 
                        onClick={() => { setIsOpen(false); navigateTo('checkout'); }}
                        className="w-full bg-black text-white py-5 font-sans font-bold uppercase tracking-[0.1em] text-[12px] hover:bg-[#B49960] transition-colors duration-500 flex items-center justify-center gap-3 px-4 rounded-sm"
                    >
                        Checkout
                    </button>
                    <button 
                        onClick={() => { setIsOpen(false); navigateTo('cart'); }}
                        className="w-full py-2 text-[10px] font-medium uppercase tracking-[0.1em] text-gray-400 hover:text-black transition-colors"
                    >
                        Review Shopping Bag
                    </button>
                </div>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
