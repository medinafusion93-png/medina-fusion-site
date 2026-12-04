import { MotionConfig } from 'framer-motion';
import CartBar from './components/CartBar';
import CategoryNav from './components/CategoryNav';
import CommandeExpress from './components/CommandeExpress';
import FaqSection from './components/FaqSection';
import Footer from './components/Footer';
import FormulesSection from './components/FormulesSection';
import Hero from './components/Hero';
import Highlights from './components/Highlights';
import MenusFetesSection from './components/MenusFetesSection';
import NoelBar from './components/NoelBar';
import OrderForm from './components/OrderForm';
import Reassurance from './components/Reassurance';
import Realisations from './components/Realisations';
import ProductSection from './components/ProductSection';
import StatusNotice from './components/StatusNotice';
import WhatsAppFab from './components/WhatsAppFab';
import WhatsAppGate from './components/WhatsAppGate';
import { CATEGORIES } from './data/products';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <a
        href="#express"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-gold focus:px-4 focus:py-2 focus:text-ink"
      >
        Aller à la commande
      </a>

      <NoelBar />
      <Hero />
      <Highlights />
      <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 lg:px-8">
        <CommandeExpress />
        <p className="mt-8 text-center text-neutral-300">
          Vous préférez choisir plat par plat ? <a href="#carte" className="font-semibold text-gold underline underline-offset-2">Composez vous-même à la carte ↓</a>
        </p>
      </div>
      <CategoryNav />

      <main id="carte" className="mx-auto max-w-6xl scroll-mt-20 space-y-16 px-4 py-12 sm:px-6 lg:px-8">
        <MenusFetesSection />
        {CATEGORIES.map((cat) => (
          <ProductSection key={cat.id} category={cat} />
        ))}
        <FormulesSection />
        <Realisations />
        <Reassurance />
        <OrderForm />
        <FaqSection />
      </main>

      <Footer />
      <CartBar />
      <WhatsAppFab />
      <StatusNotice />
      <WhatsAppGate />
    </MotionConfig>
  );
}
