'use client';
import { useState, useEffect, JSX } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiMenu, FiX, FiUsers, FiTrendingUp, FiAward, 
  FiArrowRight, FiCheckCircle, FiUserPlus, FiMail, FiStar, FiShield, FiShoppingBag, 
  FiArrowUp, FiPhone, FiMapPin, FiUser,FiCheck,
  FiPlayCircle,
} from 'react-icons/fi';
import { IoMdHome} from "react-icons/io";
import { RiMoneyRupeeCircleFill } from "react-icons/ri";
import { FaMedal, FaCrown} from "react-icons/fa";
import { HiShoppingCart, HiCurrencyRupee } from "react-icons/hi";
import Image from "next/image";
import Link from 'next/link';
import logo from "./favicon.ico";

// --- Types ---
interface NavLink {
  name: string;
  href: string;
  icon: JSX.Element;
}

interface CounterState {
  members: number;
  customers: number;
  leaders: number;
  payouts: number;
  products: number;
}

interface ProductCategory {
  name: string;
  image: string;
  description: string;
  products: number;
  commission: string;
  retailProfit: string;
  bgColor: string;
}

interface Plan {
  name: string;
  type: 'customer' | 'member';
  price: string;
  investment: string;
  pairBonus: string;
  dailyCap: string;
  features: string[];
  bonuses: string[];
  popular?: boolean;
  badge?: string;
  icon: JSX.Element;
  color: string;
  gradient: string;
}

interface SuccessStory {
  name: string;
  role: string;
  earnings: string;
  location: string;
  image: string;
  story: string;
  plan: string;
  type: 'customer' | 'member';
}

// --- Constants ---
const NAV_LINKS: NavLink[] = [
  { name: 'Home', href: '#home', icon: <IoMdHome /> },
  { name: 'Products', href: '#products', icon: <FiShoppingBag /> },
  { name: 'Plans', href: '#plans', icon: <RiMoneyRupeeCircleFill /> },
  { name: 'Success', href: '#success', icon: <FaMedal /> },
  { name: 'About', href: '#about', icon: <FiUsers /> }
];

const PRODUCT_CATEGORIES: ProductCategory[] = [
  {
    name: "Health & Nutrition",
    image: "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=80",
    description: "Premium wellness supplements with clinically proven results for vitality and longevity.",
    products: 150,
    commission: "35% Commission",
    retailProfit: "25% Retail Profit",
    bgColor: "bg-emerald-50"
  },
  {
    name: "Beauty & Skincare",
    image: "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=600&q=80",
    description: "Luxury cosmetics and anti-aging solutions with patented formulations for radiant skin.",
    products: 200,
    commission: "30% Commission",
    retailProfit: "20% Retail Profit",
    bgColor: "bg-amber-50"
  },
  {
    name: "Home Essentials",
    image: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=600&q=80",
    description: "Eco-friendly cleaning and innovative home care products with sustainable packaging.",
    products: 180,
    commission: "25% Commission",
    retailProfit: "15% Retail Profit",
    bgColor: "bg-emerald-50"
  },
  {
    name: "Fashion & Lifestyle",
    image: "https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=600&q=80",
    description: "Trendy apparel and accessories crafted with premium materials for the modern family.",
    products: 120,
    commission: "35% Commission",
    retailProfit: "25% Retail Profit",
    bgColor: "bg-amber-50"
  }
];

const PLANS: Plan[] = [
  {
    name: 'Premium Customer',
    type: 'customer',
    price: 'FREE',
    investment: 'No Investment',
    pairBonus: 'Not Applicable',
    dailyCap: 'Not Applicable',
    features: [
      'Access to 650+ Premium Products',
      'Customer Discounts (15-25%)',
      'Free Shipping Above ₹999',
      'Priority Customer Support',
      'Early Access to New Launches',
      'Loyalty Rewards Program'
    ],
    bonuses: ['Exclusive Customer Deals', 'Referral Bonuses'],
    badge: 'Best for Shoppers',
    icon: <HiShoppingCart className="text-3xl" />,
    color: 'text-slate-600',
    gradient: 'from-slate-500 to-slate-600'
  },
  {
    name: 'Starter Member',
    type: 'member',
    price: '₹1,999',
    investment: '₹1,999',
    pairBonus: '₹75/pair',
    dailyCap: '₹1,000',
    features: [
      'All Customer Benefits',
      'Earn 15-35% Commission',
      'Binary Income System',
      'Basic Business Dashboard',
      'Weekly Training Sessions',
      'Marketing Materials'
    ],
    bonuses: ['Retail Profit: 25%', 'Fast Start Bonus'],
    popular: true,
    badge: 'Most Popular',
    icon: <FiUser className="text-3xl" />,
    color: 'text-emerald-600',
    gradient: 'from-emerald-500 to-emerald-600'
  },
  {
    name: 'Professional Builder',
    type: 'member',
    price: '₹9,999',
    investment: '₹9,999',
    pairBonus: '₹300/pair',
    dailyCap: '₹15,000',
    features: [
      'All Elite Benefits',
      'Maximum Commissions',
      'Premium Dashboard',
      '24/7 Dedicated Support',
      'International Events',
      'Leadership Retreats'
    ],
    bonuses: ['Leadership Bonus: 15%', 'Royalty Income: 8%'],
    badge: 'Top Earner',
    icon: <FaCrown className="text-3xl" />,
    color: 'text-purple-600',
    gradient: 'from-purple-500 to-purple-600'
  },
];

const SUCCESS_STORIES: SuccessStory[] = [
  {
    name: 'Ananya Reddy',
    role: 'Diamond Director',
    earnings: '₹3.2L/month',
    location: 'Hyderabad',
    image: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80',
    story: 'Started as customer, loved products, upgraded to Professional. Now leading 800+ team with ₹3.2L monthly income.',
    plan: 'Professional Builder',
    type: 'member'
  },
  {
    name: 'Rohit Malhotra',
    role: 'Premium Customer',
    earnings: 'Saves ₹12k/year',
    location: 'Delhi',
    image: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=400&q=80',
    story: 'Happy customer for 2 years. Love the quality and discounts. Referred 15 friends and earned bonuses!',
    plan: 'Premium Customer',
    type: 'customer'
  },
  {
    name: 'Priya Nair',
    role: 'Elite Partner',
    earnings: '₹1.8L/month',
    location: 'Bangalore',
    image: 'https://images.unsplash.com/photo-1554151228-14d9def656e4?auto=format&fit=crop&w=400&q=80',
    story: 'From corporate to entrepreneurship. Built 300+ team in 1 year with Elite plan. Achieved financial freedom!',
    plan: 'Elite Partner',
    type: 'member'
  },
];


// --- Sub-Components ---
const Navbar = ({ scrolled, menuOpen, setMenuOpen, activeSection }: { scrolled: boolean, menuOpen: boolean, setMenuOpen: (v: boolean) => void, activeSection: string }) => (
  <nav className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${scrolled ? 'bg-white/95 backdrop-blur-lg shadow-lg py-2' : 'bg-transparent py-4'}`}>
    <div className="container mx-auto px-4 sm:px-6 flex justify-between items-center">
      {/* Logo */}
      <Link href="#home" className="flex items-center gap-3 group">
        <div className="relative w-10 h-10 md:w-12 md:h-12">
          <Image src={logo} alt="ProfitPulse Logo" fill className="object-contain" priority />
        </div>
        <div className="flex flex-col">
          <span className="text-xl md:text-2xl font-bold text-slate-900 leading-none font-poppins group-hover:text-emerald-700 transition-colors">
            Profit<span className="text-emerald-600">Pulse</span>
          </span>
          <span className="text-[10px] md:text-xs text-slate-500 font-medium">Network Marketing</span>
        </div>
      </Link>

      {/* Desktop Menu */}
      <div className="hidden lg:flex items-center gap-1">
        {NAV_LINKS.map((link) => (
          <Link
            key={link.name}
            href={link.href}
            className={`flex items-center gap-2 px-3 py-2 md:px-4 md:py-2 text-sm font-semibold rounded-xl transition-all duration-200 group ${
              activeSection === link.href.substring(1)
                ? 'text-emerald-600 bg-emerald-50 shadow-sm'
                : 'text-slate-700 hover:text-emerald-600 hover:bg-emerald-50'
            }`}
          >
            <span className={`text-lg transition-transform ${
              activeSection === link.href.substring(1) ? 'text-emerald-600 scale-110' : 'text-amber-500 group-hover:scale-110'
            }`}>{link.icon}</span>
            <span className="hidden md:inline">{link.name}</span>
          </Link>
        ))}
        <div className="w-px h-6 bg-slate-200 mx-2 md:mx-4"></div>
        <Link 
          href="/auth/login" 
          className="flex items-center gap-2 bg-linear-to-r from-amber-500 to-amber-600 text-white px-4 py-2 md:px-6 md:py-2.5 rounded-xl font-bold text-sm hover:from-amber-600 hover:to-amber-700 transition-all duration-200 shadow-lg shadow-amber-200 hover:shadow-amber-300 hover:scale-105"
        >
          <FiUserPlus className="text-lg" /> <span className="hidden sm:inline">Get Started</span>
        </Link>
      </div>

      {/* Mobile Toggle */}
      <button
        className="lg:hidden p-2 text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
        onClick={() => setMenuOpen(!menuOpen)}
      >
        {menuOpen ? <FiX size={24} /> : <FiMenu size={24} />}
      </button>
    </div>

    {/* Mobile Dropdown */}
    <AnimatePresence>
      {menuOpen && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="lg:hidden bg-white/95 backdrop-blur-lg border-b border-emerald-100 overflow-hidden shadow-2xl"
        >
          <div className="p-4 space-y-2">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-3 p-3 rounded-xl text-sm font-medium transition-colors group ${
                  activeSection === link.href.substring(1)
                    ? 'bg-emerald-50 text-emerald-600'
                    : 'hover:bg-emerald-50 text-slate-700'
                }`}
              >
                <span className={`text-xl transition-transform ${
                  activeSection === link.href.substring(1) ? 'text-emerald-600 scale-110' : 'text-amber-500 group-hover:scale-110'
                }`}>{link.icon}</span>
                {link.name}
              </Link>
            ))}
            <Link
              href="/auth/login"
              onClick={() => setMenuOpen(false)}
              className="flex items-center justify-center gap-2 w-full bg-linear-to-r from-amber-500 to-amber-600 text-white p-3 rounded-xl font-bold mt-4 hover:from-amber-600 hover:to-amber-700 transition-all hover:scale-105"
            >
              <FiUserPlus /> Get Started
            </Link>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  </nav>
);

const HeroSection = ({ counters }: { counters: CounterState }) => {
  return (
 <section
  id="home"
  className="relative w-full min-h-screen overflow-hidden flex items-center bg-linear-to-br from-white via-emerald-50/30 to-amber-50/30"
>
  {/* SUBTLE BACKGROUND MESH */}
  <div className="absolute inset-0 pointer-events-none">
    <div className="absolute top-0 left-0 w-[500px] h-[400px] bg-emerald-100/20 blur-[120px]" />
    <div className="absolute bottom-0 right-0 w-[550px] h-[450px] bg-amber-100/25 blur-[150px]" />
    <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.6)_0%,transparent_60%)]" />
  </div>

  <div className="container mx-auto px-6 relative z-3 py-20">
    <div className="grid lg:grid-cols-2 gap-16 items-center">

      {/* LEFT CONTENT */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-8 text-center lg:text-left"
      >
        {/* BADGE */}
        <div className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/60 backdrop-blur-xl border border-emerald-200/40 rounded-full shadow-sm">
          <span className="w-2 h-2 bg-emerald-600 rounded-full" />
          <span className="font-medium text-emerald-700 text-sm">
            {counters.members.toLocaleString()}+ Members Trust Us
          </span>
        </div>

        {/* HEADING */}
        <h1 className=" font-poppins text-4xl sm:text-5xl lg:text-6xl font-bold text-slate-900 leading-[1.1] tracking-tight">
          Build Your
          <span className=" font-poppins block text-transparent bg-clip-text  bg-linear-to-r from-emerald-500 via-amber-500 to-emerald-700">
            Financial Empire
          </span>
        </h1>

        {/* SUBTEXT */}
        <p className="text-lg md:text-xl text-slate-600 max-w-xl mx-auto lg:mx-0 leading-relaxed">
          India's fastest-growing network marketing ecosystem. Join thousands of
          entrepreneurs building wealth with premium products and a proven binary model.
        </p>

        {/* CTA BUTTONS */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start pt-2">
          <Link
            href="/auth/signup"
            className="group px-8 py-4 rounded-xl bg-emerald-600 text-white font-semibold shadow-lg hover:bg-emerald-800 transition-all"
          >
            <span className="flex items-center gap-2">
              Start Earning Today
              <FiArrowRight className="group-hover:translate-x-1 transition" />
            </span>
          </Link>

          <Link
            href="#plans"
            className="px-8 py-4 rounded-xl border border-amber-500 text-amber-600 font-semibold bg-white hover:bg-amber-50 transition"
          >
            <div className="flex items-center gap-2">
              <FiPlayCircle /> Watch Success Story
            </div>
          </Link>
        </div>

        {/* TRUST INDICATORS */}
        <div className="flex flex-wrap gap-4 pt-4 justify-center lg:justify-start">
          {[
            { icon: <FiShield />, text: "100% Secure" },
            { icon: <FiCheckCircle />, text: "7-Day Guarantee" },
            { icon: <FiUsers />, text: "24/7 Support" },
          ].map((item, idx) => (
            <div
              key={idx}
              className="flex items-center gap-2 px-4 py-2 bg-white/60 backdrop-blur-xl border border-slate-200/30 rounded-lg shadow-sm"
            >
              <span className="text-emerald-700">{item.icon}</span>
              <p className="text-sm text-slate-700 font-medium">{item.text}</p>
            </div>
          ))}
        </div>
      </motion.div>

      {/* RIGHT SIDE IMAGE + FLOATING CARDS */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.7 }}
        className="relative"
      >
        {/* LIGHT OUTLINE BEHIND IMAGE */}
        <div className="absolute -inset-4 bg-linear-to-br from-emerald-100/40 to-amber-100/40 blur-xl rounded-3xl" />

        {/* MAIN IMAGE */}
        <div className="relative rounded-3xl overflow-hidden shadow-xl border border-white/60">
          <img
            src="https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=1200&q=80"
            alt="Team"
            className="w-full h-[450px] object-cover"
          />
        </div>

        {/* MONTHLY INCOME CARD */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="absolute bottom-6 right-6 bg-white/55 border border-emerald-300/40 backdrop-blur-xl shadow-xl rounded-xl px-5 py-4"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-200/70 rounded-full flex items-center justify-center">
              <HiCurrencyRupee className="text-emerald-700 text-xl" />
            </div>
            <div>
              <p className="text-xs text-slate-700">Monthly Income</p>
              <p className="text-lg font-semibold text-slate-900">
                ₹{Math.floor(counters.payouts * 1.4).toLocaleString()}+
              </p>
            </div>
          </div>
        </motion.div>

        {/* WEEKLY PAYOUT */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.55 }}
          className="absolute top-6 left-6 bg-white/55 border border-amber-300/40 backdrop-blur-xl shadow-xl rounded-xl px-5 py-4"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-200/70 rounded-full flex items-center justify-center">
              <HiCurrencyRupee className="text-amber-700 text-xl" />
            </div>
            <div>
              <p className="text-xs text-slate-700">Weekly Payout</p>
              <p className="text-lg font-semibold text-slate-900">
                ₹{Math.floor(counters.payouts / 8).toLocaleString()}+
              </p>
            </div>
          </div>
        </motion.div>
     
      </motion.div>

    </div>
  </div>
</section>

  );
};



const ProductsSection = () => (
  <section id="products" className="py-12 md:py-20 bg-linear-to-b from-white to-slate-50 relative overflow-hidden">
    <div className="container mx-auto px-4 sm:px-6 relative z-10">
      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-50px" }}
        className="text-center max-w-4xl mx-auto mb-8 md:mb-16"
      >
        <h2 className="text-emerald-600 font-bold text-xs md:text-sm uppercase tracking-widest mb-2 md:mb-3 flex items-center justify-center gap-2">
          <FiShoppingBag /> Premium Product Portfolio
        </h2>
        <h3 className="text-2xl md:text-4xl lg:text-5xl font-bold text-slate-900 mb-4 md:mb-6 font-poppins">Products That Build Empires</h3>
        <p className="text-slate-600 text-sm md:text-lg leading-relaxed font-light px-4">
          High-demand, premium quality products with exceptional margins. Perfect for customers who love quality and members who love profits.
        </p>
      </motion.div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-8">
        {PRODUCT_CATEGORIES.map((cat, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.6, delay: idx * 0.1 }}
            className="group relative bg-white rounded-xl md:rounded-3xl overflow-hidden hover:shadow-lg md:hover:shadow-2xl hover:shadow-emerald-100/50 border border-slate-100 transition-all duration-500 hover:-translate-y-2"
          >
            {/* Product Image */}
            <div className="relative h-36 md:h-48 overflow-hidden">
              <img 
                src={cat.image} 
                alt={cat.name}
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-linear-to-t from-black/20 to-transparent"></div>
              <div className="absolute top-2 right-2 md:top-4 md:right-4 bg-white/90 backdrop-blur-sm px-2 py-0.5 md:px-3 md:py-1 rounded-full text-xs md:text-sm font-bold text-slate-800">
                {cat.products}+ Items
              </div>
            </div>

            {/* Content */}
            <div className="p-4 md:p-6">
              <h4 className="text-base md:text-xl font-bold text-slate-900 mb-2 md:mb-3 group-hover:text-emerald-700 transition-colors">{cat.name}</h4>
              <p className="text-slate-500 text-xs md:text-sm mb-4 md:mb-6 leading-relaxed min-h-12">{cat.description}</p>
              
              {/* Commission Badges */}
              <div className="space-y-2 md:space-y-3 pt-3 md:pt-4 border-t border-slate-100">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] md:text-xs font-semibold bg-emerald-100 text-emerald-700 px-2 py-0.5 md:px-3 md:py-1 rounded-full group-hover:bg-emerald-600 group-hover:text-white transition-colors flex items-center gap-1">
                    <FiTrendingUp className="hidden md:inline" /> {cat.commission}
                  </span>
                </div>
                <div className="text-[10px] md:text-xs font-semibold text-amber-600 bg-amber-50 px-2 py-0.5 md:px-3 md:py-1 rounded-full text-center group-hover:bg-amber-100 transition-colors">
                  {cat.retailProfit}
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Bottom CTA */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="text-center mt-8 md:mt-12 pt-6 md:pt-8 border-t border-slate-100"
      >
        <p className="text-slate-600 max-w-2xl mx-auto text-sm md:text-lg leading-relaxed mb-4 md:mb-6 font-light px-4">
          All products come with comprehensive training, marketing materials, and dedicated support to ensure your success.
        </p>
        <Link href="#plans" className="inline-flex items-center gap-2 bg-linear-to-r from-amber-500 to-amber-600 text-white px-6 py-2 md:px-8 md:py-3 rounded-lg md:rounded-xl font-bold hover:shadow-lg hover:scale-105 transition-all duration-300 text-sm md:text-base">
          <FiShoppingBag /> Start Shopping Now
        </Link>
      </motion.div>
    </div>
  </section>
);

const AboutSection = () => (
  <section id="about" className="py-12 md:py-20 bg-white relative overflow-hidden">
    <div className="container mx-auto px-4 sm:px-6">
      <div className="grid lg:grid-cols-2 gap-8 md:gap-16 items-center">
        {/* Left Content */}
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          className="space-y-6 md:space-y-8"
        >
          <div>
            <h2 className="text-emerald-600 font-bold text-xs md:text-sm uppercase tracking-widest mb-2 md:mb-3">About ProfitPulse</h2>
            <h3 className="text-2xl md:text-4xl lg:text-5xl font-bold text-slate-900 mb-4 md:mb-6 font-poppins">Building Legacies Since 2018</h3>
            <p className="text-slate-600 text-sm md:text-lg leading-relaxed mb-4 md:mb-6 font-light">
              ProfitPulse was founded with a simple vision: to create India's most transparent and rewarding 
              network marketing platform. We combine premium products with a proven binary compensation system 
              to help ordinary people achieve extraordinary financial success.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 md:gap-6">
            {[
              { icon: <FiShield />, title: 'Trust & Transparency', desc: '100% compliant with Indian regulations' },
              { icon: <FiAward />, title: 'Proven Success', desc: '85,000+ successful members' },
              { icon: <FiTrendingUp />, title: 'Growth Focused', desc: 'Consistent 200% YoY growth' },
              { icon: <FiUsers />, title: 'Community Driven', desc: 'Strong support system and training' }
            ].map((item, index) => (
              <div key={index} className="flex items-start gap-3 p-3 md:p-4 rounded-xl md:rounded-2xl hover:bg-slate-50 transition-colors">
                <div className="w-8 h-8 md:w-12 md:h-12 bg-emerald-100 rounded-lg md:rounded-xl flex items-center justify-center text-emerald-600 text-base md:text-xl shrink-0">
                  {item.icon}
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 mb-1 text-sm md:text-base">{item.title}</h4>
                  <p className="text-slate-500 text-xs md:text-sm font-light leading-tight">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Right Visual */}
        <motion.div
          initial={{ opacity: 0, x: 30 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          className="relative mt-8 lg:mt-0"
        >
          <div className="grid grid-cols-2 gap-3 md:gap-4">
            <div className="space-y-3 md:space-y-4">
              <div className="rounded-xl md:rounded-2xl overflow-hidden shadow-lg">
                <img 
                  src="https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=400&q=80" 
                  alt="Training Session"
                  className="w-full h-32 md:h-48 object-cover"
                />
              </div>
              <div className="rounded-xl md:rounded-2xl overflow-hidden shadow-lg">
                <img 
                  src="https://images.unsplash.com/photo-1517048676732-d65bc937f952?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTZ8fG9mZmljZXxlbnwwfHwwfHx8MA%3D%3D"
                  alt="Product Launch"
                  className="w-full h-24 md:h-32 object-cover"
                />
              </div>
            </div>
            <div className="space-y-3 md:space-y-4 pt-4 md:pt-8">
              <div className="rounded-xl md:rounded-2xl overflow-hidden shadow-lg">
                <img 
                  src="https://images.unsplash.com/photo-1542744173-8e7e53415bb0?auto=format&fit=crop&w=400&q=80" 
                  alt="Team Meeting"
                  className="w-full h-24 md:h-32 object-cover"
                />
              </div>
              <div className="rounded-xl md:rounded-2xl overflow-hidden shadow-lg">
                <img 
                  src="https://images.unsplash.com/photo-1559136555-9303baea8ebd?auto=format&fit=crop&w=400&q=80" 
                  alt="Success Celebration"
                  className="w-full h-32 md:h-48 object-cover"
                />
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  </section>
);

const PlansSection = () => (
  <section id="plans" className="py-12 md:py-20 bg-linear-to-b from-slate-50 to-white relative overflow-hidden">
    <div className="container mx-auto px-4 sm:px-6 relative z-10">
      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-50px" }}
        className="text-center mb-8 md:mb-16"
      >
        <h2 className="text-emerald-600 font-bold text-xs md:text-sm uppercase tracking-widest mb-2 md:mb-3">Choose Your Success Path</h2>
        <h3 className="text-2xl md:text-4xl lg:text-5xl font-bold text-slate-900 mb-3 md:mb-4 font-poppins">Membership Plans</h3>
        <p className="text-slate-600 text-sm md:text-lg max-w-2xl mx-auto font-light px-4">
          Whether you're here to shop or build an empire, we have the perfect plan to match your ambitions.
        </p>
      </motion.div>

      {/* Plans Grid - 3 Cards Only */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-8 max-w-6xl mx-auto">
        {PLANS.map((plan, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: index * 0.1 }}
            className={`group relative ${plan.popular ? 'sm:col-span-2 lg:col-span-1 sm:order-2 lg:order-0' : ''}`}
          >
            {/* Popular Badge */}
            {plan.popular && (
              <div className="absolute -top-2 md:-top-4 left-1/2 transform -translate-x-1/2 z-20">
                <div className="bg-linear-to-r from-amber-500 to-amber-600 text-white px-4 py-1 md:px-6 md:py-2 rounded-full text-xs font-bold flex items-center gap-2 shadow-lg shadow-amber-500/25">
                  <FiStar className="text-white" />
                  <span className="hidden sm:inline">MOST POPULAR</span>
                  <span className="sm:hidden">POPULAR</span>
                </div>
              </div>
            )}

            {/* Plan Card */}
            <div className={`relative rounded-2xl md:rounded-3xl overflow-hidden h-full flex flex-col transition-all duration-500 hover:-translate-y-1 md:hover:-translate-y-2 ${
              plan.popular 
                ? 'shadow-xl md:shadow-2xl shadow-amber-200/50 border border-amber-300' 
                : 'shadow-lg md:shadow-xl shadow-emerald-100/30 border border-slate-200'
            }`}>
              
              {/* Gradient Header */}
              <div className={`bg-linear-to-r ${plan.gradient} p-6 md:p-8 text-white`}>
                <div className="flex items-center justify-between mb-3 md:mb-4">
                  <div className="flex items-center gap-2 md:gap-3">
                    <div className="bg-white/20 p-2 md:p-3 rounded-xl md:rounded-2xl backdrop-blur-sm">
                      {plan.icon}
                    </div>
                    <div>
                      <h3 className="text-lg md:text-2xl font-bold">{plan.name}</h3>
                      <p className="text-white/80 text-xs md:text-sm font-light">
                        {plan.type === 'customer' ? 'For Smart Shoppers' : 'For Ambitious Entrepreneurs'}
                      </p>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-baseline gap-2">
                  <div className="text-2xl md:text-4xl font-bold">{plan.price}</div>
                  {plan.type !== 'customer' && (
                    <div className="text-white/80 text-sm md:text-lg font-light">one-time</div>
                  )}
                </div>
                {plan.type === 'customer' && (
                  <div className="text-white/80 text-xs md:text-sm font-light mt-1">No commitment required</div>
                )}
              </div>

              {/* Content */}
              <div className="bg-white p-6 md:p-8 flex-1">
                {/* Investment & Earnings */}
                {plan.type === 'member' && (
                  <div className="grid grid-cols-2 gap-3 md:gap-4 mb-6 md:mb-8">
                    <div className="text-center p-3 md:p-4 bg-slate-50 rounded-xl md:rounded-2xl group-hover:bg-emerald-50 transition-colors">
                      <div className="text-[10px] md:text-xs text-slate-500 uppercase font-bold mb-1 md:mb-2">Investment</div>
                      <div className="text-base md:text-lg font-bold text-slate-900">{plan.investment}</div>
                    </div>
                    <div className="text-center p-3 md:p-4 bg-slate-50 rounded-xl md:rounded-2xl group-hover:bg-amber-50 transition-colors">
                      <div className="text-[10px] md:text-xs text-slate-500 uppercase font-bold mb-1 md:mb-2">Pair Bonus</div>
                      <div className="text-base md:text-lg font-bold text-slate-900">{plan.pairBonus}</div>
                    </div>
                  </div>
                )}

                {/* Features */}
                <div className="space-y-4 md:space-y-6 mb-6 md:mb-8">
                  <h4 className="font-bold text-slate-900 text-base md:text-lg flex items-center gap-2">
                    <FiCheckCircle className="text-emerald-500" />
                    <span className="text-sm md:text-base">What's Included:</span>
                  </h4>
                  <ul className="space-y-2 md:space-y-4">
                    {plan.features.map((feature, idx) => (
                      <li key={idx} className="flex items-start gap-2 md:gap-3 text-slate-600">
                        <FiCheck className={`shrink-0 mt-0.5 md:mt-1 ${
                          plan.popular ? 'text-amber-500' : 'text-emerald-500'
                        }`} />
                        <span className="text-xs md:text-sm leading-relaxed font-light">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Bonuses */}
                {plan.bonuses.length > 0 && (
                  <div className={`p-3 md:p-4 rounded-xl md:rounded-2xl mb-4 md:mb-6 ${
                    plan.popular ? 'bg-amber-50 border border-amber-200' : 'bg-emerald-50 border border-emerald-200'
                  }`}>
                    <h5 className="font-bold text-slate-900 mb-1 md:mb-2 flex items-center gap-2 text-sm md:text-base">
                      <FiAward className={plan.popular ? 'text-amber-500' : 'text-emerald-500'} />
                      <span className="text-xs md:text-sm">Exclusive Bonuses:</span>
                    </h5>
                    <div className="space-y-1 md:space-y-2">
                      {plan.bonuses.map((bonus, idx) => (
                        <div key={idx} className="text-xs md:text-sm text-slate-700 font-light flex items-center gap-2">
                          <FiStar size={10} className={plan.popular ? 'text-amber-500' : 'text-emerald-500'} />
                          {bonus}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* CTA Button */}
              <div className="p-6 md:p-8 pt-2 md:pt-4">
                <button className={`w-full py-3 md:py-4 rounded-xl md:rounded-2xl font-bold text-sm md:text-lg transition-all duration-300 group relative overflow-hidden ${
                  plan.popular
                    ? 'bg-linear-to-r from-amber-500 to-amber-600 text-white hover:shadow-xl md:hover:shadow-2xl hover:shadow-amber-500/25 hover:scale-105'
                    : plan.type === 'customer'
                    ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 hover:scale-105'
                    : 'bg-linear-to-r from-emerald-600 to-emerald-700 text-white hover:shadow-xl md:hover:shadow-2xl hover:shadow-emerald-500/25 hover:scale-105'
                }`}>
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    {plan.type === 'customer' ? 'Start Shopping' : 'Get Started Now'}
                    <FiArrowRight className="group-hover:translate-x-1 transition-transform" />
                  </span>
                  <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                </button>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Trust Badges */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="text-center mt-8 md:mt-16 pt-6 md:pt-8 border-t border-slate-200"
      >
        <div className="flex flex-wrap justify-center gap-3 md:gap-8 text-slate-600">
          {[
            { icon: <FiShield className="text-emerald-500" />, text: '7-Day Money Back' },
            { icon: <FiUsers className="text-amber-500" />, text: '24/7 Support' },
            { icon: <FiAward className="text-emerald-500" />, text: '85,000+ Members' },
            { icon: <FiCheckCircle className="text-amber-500" />, text: '100% Compliance' }
          ].map((item, index) => (
            <div key={index} className="flex items-center gap-2 bg-white/80 backdrop-blur-sm px-3 py-2 md:px-4 md:py-3 rounded-xl md:rounded-2xl border border-slate-200">
              {item.icon}
              <span className="text-xs md:text-sm font-medium text-slate-700 hidden sm:inline">{item.text}</span>
              <span className="text-xs md:text-sm font-medium text-slate-700 sm:hidden">{item.text.split(' ')[0]}</span>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  </section>
);

const SuccessSection = () => (
  <section id="success" className="py-12 md:py-20 bg-white relative overflow-hidden">
    <div className="container mx-auto px-4 sm:px-6 relative z-10">
      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-50px" }}
        className="text-center mb-8 md:mb-16"
      >
        <h2 className="text-emerald-600 font-bold text-xs md:text-sm uppercase tracking-widest mb-2 md:mb-3">Real Success Stories</h2>
        <h3 className="text-2xl md:text-4xl lg:text-5xl font-bold text-slate-900 mb-4 md:mb-6 font-poppins">From Dreams to Reality</h3>
        <p className="text-slate-600 text-sm md:text-lg leading-relaxed max-w-2xl mx-auto font-light px-4">
          Discover how ordinary people achieved extraordinary success with ProfitPulse.
        </p>
      </motion.div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-8">
        {SUCCESS_STORIES.map((story, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.6, delay: idx * 0.1 }}
            className="group relative bg-white rounded-xl md:rounded-3xl p-4 md:p-8 border border-slate-100 hover:shadow-lg md:hover:shadow-2xl hover:shadow-emerald-100/50 transition-all duration-500 hover:-translate-y-1 md:hover:-translate-y-3"
          >
            {/* Profile Section */}
            <div className="flex items-center gap-3 md:gap-4 mb-4 md:mb-6">
              <div className="relative">
                <div className="w-12 h-12 md:w-16 md:h-16 rounded-lg md:rounded-2xl overflow-hidden border-2 border-white shadow-lg group-hover:border-emerald-200 transition-colors">
                  <img src={story.image} alt={story.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300" />
                </div>
                {story.type === 'member' && (
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 md:w-6 md:h-6 bg-amber-500 rounded-full flex items-center justify-center">
                    <FiStar className="text-white text-[8px] md:text-xs" />
                  </div>
                )}
              </div>
              <div>
                <h4 className="font-bold text-slate-900 group-hover:text-emerald-700 transition-colors text-sm md:text-lg">{story.name}</h4>
                <p className="text-emerald-600 text-xs md:text-sm font-bold">{story.role}</p>
                <div className={`text-[10px] md:text-xs px-1.5 py-0.5 md:px-2 md:py-1 rounded-full mt-0.5 inline-block ${
                  story.type === 'member' 
                    ? 'bg-amber-100 text-amber-700' 
                    : 'bg-emerald-100 text-emerald-700'
                }`}>
                  {story.type === 'member' ? 'Top Member' : 'Premium Customer'}
                </div>
              </div>
            </div>
            
            {/* Story */}
            <p className="text-slate-600 italic text-xs md:text-sm mb-4 md:mb-6 leading-relaxed group-hover:text-slate-700 transition-colors font-light">"{story.story}"</p>
            
            {/* Stats */}
            <div className="flex items-center justify-between pt-3 md:pt-4 border-t border-slate-200 group-hover:border-emerald-200 transition-colors">
              <div>
                <div className="text-[10px] md:text-xs text-slate-500 uppercase font-bold">
                  {story.type === 'member' ? 'Monthly Income' : 'Annual Savings'}
                </div>
                <div className="text-slate-900 font-bold group-hover:text-emerald-600 transition-colors text-sm md:text-base">{story.earnings}</div>
              </div>
              <div className="text-right">
                <div className="text-[10px] md:text-xs text-slate-500 uppercase font-bold">Location</div>
                <div className="text-slate-900 font-bold text-xs md:text-sm flex items-center gap-1 justify-end">
                  <FiMapPin size={10} className="md:hidden" />
                  <FiMapPin size={12} className="hidden md:block" /> 
                  {story.location}
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* CTA Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="text-center mt-8 md:mt-12 pt-6 md:pt-8 border-t border-slate-100"
      >
        <p className="text-slate-600 text-sm md:text-lg mb-4 md:mb-6 font-light">Ready to write your success story?</p>
        <Link href="#join" className="inline-flex items-center gap-2 bg-linear-to-r from-amber-500 to-amber-600 text-white px-6 py-3 md:px-8 md:py-4 rounded-xl md:rounded-2xl font-bold hover:shadow-lg hover:scale-105 transition-all duration-300 text-sm md:text-base">
          <FiUserPlus /> Start Your Journey Today
        </Link>
      </motion.div>
    </div>
  </section>
);

const JoinSection = () => (
  <section id="join" className="py-12 md:py-20 bg-linear-to-r from-emerald-900 via-emerald-800 to-emerald-900 text-white relative overflow-hidden">
    {/* Background Elements */}
    <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=2000&q=80')] bg-cover bg-center opacity-10"></div>
    <div className="absolute inset-0 bg-linear-to-r from-emerald-900/95 to-emerald-800/95"></div>
    
    <div className="container mx-auto px-4 sm:px-6 text-center relative z-10">
      <motion.h2 
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="text-2xl md:text-4xl lg:text-5xl font-bold mb-4 md:mb-6 font-poppins"
      >
        Ready to Launch Your Empire?
      </motion.h2>
      <motion.p 
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: 0.1 }}
        className="text-emerald-100 text-sm md:text-xl mb-6 md:mb-8 max-w-3xl mx-auto leading-relaxed font-light px-4"
      >
        Join 85,000+ entrepreneurs and customers who have already started their journey to financial freedom and premium lifestyle.
      </motion.p>
      
      {/* Stats */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: 0.2 }}
        className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 mb-8 md:mb-12 max-w-2xl mx-auto"
      >
        {[
          { value: '85K+', label: 'Community' },
          { value: '₹45Cr+', label: 'Paid Out' },
          { value: '650+', label: 'Products' },
          { value: '100%', label: 'Success' }
        ].map((stat, index) => (
          <div key={index} className="text-center">
            <div className="text-xl md:text-2xl lg:text-3xl font-bold text-white">{stat.value}</div>
            <div className="text-emerald-200 text-xs md:text-sm font-light">{stat.label}</div>
          </div>
        ))}
      </motion.div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: 0.3 }}
        className="flex flex-col sm:flex-row justify-center gap-3 md:gap-4"
      >
        <Link href="/auth/signup" className="group bg-amber-500 text-white px-6 py-3 md:px-8 md:py-4 rounded-xl md:rounded-2xl font-bold hover:bg-amber-600 transition-all duration-300 flex items-center justify-center gap-2 md:gap-3 shadow-lg hover:shadow-amber-500/25 hover:scale-105 text-sm md:text-lg">
          <FiUserPlus className="group-hover:scale-110 transition-transform" /> 
          <span>Become a Member</span>
        </Link>
        <Link href="/auth/signup" className="group bg-transparent border-2 border-emerald-400 text-white px-6 py-3 md:px-8 md:py-4 rounded-xl md:rounded-2xl font-bold hover:bg-emerald-700 transition-all duration-300 flex items-center justify-center gap-2 md:gap-3 hover:scale-105 text-sm md:text-lg">
          <HiShoppingCart className="group-hover:scale-110 transition-transform" /> 
          <span>Shop as Customer</span>
        </Link>
      </motion.div>

      {/* Guarantee Badge */}
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        transition={{ delay: 0.4 }}
        className="mt-6 md:mt-8 inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-2 md:px-6 md:py-3 rounded-xl md:rounded-2xl border border-white/20"
      >
        <FiShield className="text-amber-400" />
        <span className="text-emerald-100 text-xs md:text-sm font-light">7-Day Money Back Guarantee • Secure Signup</span>
      </motion.div>
    </div>
  </section>
);

const Footer = () => (
  <footer className="bg-slate-900 text-white pt-12 md:pt-16 pb-6 md:pb-8 relative overflow-hidden">
    <div className="container mx-auto px-4 sm:px-6 relative z-10">
      <div className="grid md:grid-cols-4 gap-6 md:gap-8 mb-6 md:mb-8">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2 md:gap-3 mb-3 md:mb-4">
            <div className="relative w-8 h-8 md:w-10 md:h-10">
              <Image src={logo} alt="Logo" fill className="object-contain" />
            </div>
            <span className="text-xl md:text-2xl font-bold text-white font-poppins">ProfitPulse</span>
          </div>
          <p className="text-slate-300 text-xs md:text-sm leading-relaxed max-w-md font-light">
            Empowering individuals through India's most innovative product-based network marketing ecosystem. 
            Built on trust, transparency, and cutting-edge technology for your success.
          </p>
          <div className="flex gap-3 md:gap-4 mt-4 md:mt-6">
            {[FiMail, FiPhone].map((Icon, index) => (
              <div key={index} className="w-8 h-8 md:w-10 md:h-10 bg-slate-800 rounded-lg md:rounded-xl flex items-center justify-center hover:bg-emerald-600 transition-colors cursor-pointer">
                <Icon className="text-slate-300 text-sm md:text-base" />
              </div>
            ))}
          </div>
        </div>

        <div>
          <h4 className="font-bold text-white mb-3 md:mb-4 text-base md:text-lg">Quick Links</h4>
          <ul className="space-y-2 text-xs md:text-sm text-slate-300">
            {NAV_LINKS.map(link => (
              <li key={link.name}>
                <a href={link.href} className="hover:text-emerald-400 flex items-center gap-2 transition-colors group font-light">
                  <FiArrowRight size={10} className="md:hidden group-hover:translate-x-1 transition-transform" />
                  <FiArrowRight size={12} className="hidden md:block group-hover:translate-x-1 transition-transform" />
                  {link.name}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="font-bold text-white mb-3 md:mb-4 text-base md:text-lg">Contact Info</h4>
          <ul className="space-y-2 text-xs md:text-sm text-slate-300">
            <li className="flex items-center gap-2 md:gap-3 hover:text-emerald-400 transition-colors group font-light">
              <FiPhone className="text-emerald-500 group-hover:scale-110 transition-transform text-sm md:text-base" /> 
              <span>+91 98765 43210</span>
            </li>
            <li className="flex items-center gap-2 md:gap-3 hover:text-emerald-400 transition-colors group font-light">
              <FiMail className="text-amber-500 group-hover:scale-110 transition-transform text-sm md:text-base" /> 
              <span>support@profitpulse.com</span>
            </li>
            <li className="flex items-start gap-2 md:gap-3 hover:text-emerald-400 transition-colors group font-light">
              <FiMapPin className="text-emerald-500 mt-0.5 md:mt-1 group-hover:scale-110 transition-transform text-sm md:text-base" /> 
              <span>123, Business Bay,<br/>Mumbai, India - 400001</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="pt-6 md:pt-8 border-t border-slate-800 flex flex-col md:flex-row justify-between items-center gap-3 md:gap-4 text-xs md:text-sm text-slate-400">
        <p className="font-light text-center md:text-left">&copy; {new Date().getFullYear()} ProfitPulse Network Pvt Ltd. All rights reserved.</p>
        <div className="flex gap-3 md:gap-6">
          {['Privacy Policy', 'Terms of Service', 'Refund Policy'].map((item, index) => (
            <a key={index} href="#" className="hover:text-emerald-400 transition-colors font-light">
              {item}
            </a>
          ))}
        </div>
      </div>
    </div>
  </footer>
);

// --- Main Component ---
export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [scrolled, setScrolled] = useState<boolean>(false);
  const [counters, setCounters] = useState<CounterState>({
    members: 0, customers: 0, leaders: 0, payouts: 0, products: 0
  });
  const [showScrollTop, setShowScrollTop] = useState<boolean>(false);
  const [activeSection, setActiveSection] = useState<string>('home');

  // Scroll Listener
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
      setShowScrollTop(window.scrollY > 500);

      // Active section detection
      const sections = ['home', 'products', 'plans', 'success', 'about', 'join'];
      const currentSection = sections.find(section => {
        const element = document.getElementById(section);
        if (element) {
          const rect = element.getBoundingClientRect();
          return rect.top <= 100 && rect.bottom >= 100;
        }
        return false;
      });

      if (currentSection) {
        setActiveSection(currentSection);
      }
    };
    
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Counter Animation
  useEffect(() => {
    const target = { 
      members: 85000, 
      customers: 4500, 
      leaders: 3200, 
      payouts: 45000, 
      products: 1000 
    };
    const duration = 2500;
    const start = performance.now();

    function tick(now: number) {
      const progress = Math.min((now - start) / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 4);
      setCounters({
        members: Math.floor(target.members * ease),
        customers: Math.floor(target.customers * ease),
        leaders: Math.floor(target.leaders * ease),
        payouts: Math.floor(target.payouts * ease),
        products: Math.floor(target.products * ease),
      });
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="font-sans text-slate-800 bg-white selection:bg-emerald-100 selection:text-emerald-900 overflow-x-hidden">
      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap');
        
        .font-poppins {
          font-family: 'Poppins', sans-serif;
        }
        
        @keyframes linear-x { 
          0%, 100% { 
            background-position: 0% 50%; 
          } 
          50% { 
            background-position: 100% 50%; 
          } 
        }
        @keyframes float { 
          0%, 100% { 
            transform: translateY(0px); 
          } 
          50% { 
            transform: translateY(-10px); 
          } 
        }
        .animate-linear-x { 
          animation: linear-x 3s ease infinite; 
          background-size: 200% 200%; 
        }
        .animate-float {
          animation: float 6s ease-in-out infinite;
        }
        .animation-delay-2000 { 
          animation-delay: 2s; 
        }
        .bg-size-200 {
          background-size: 200% 200%;
        }
        html { 
          scroll-behavior: smooth; 
        }
      `}</style>

      <Navbar scrolled={scrolled} menuOpen={menuOpen} setMenuOpen={setMenuOpen} activeSection={activeSection} />
      <HeroSection counters={counters} />
      <ProductsSection />
      <AboutSection />
      <PlansSection />
      <SuccessSection />
      <JoinSection />
      <Footer />

      {/* Scroll Top Button */}
      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            initial={{ opacity: 0, scale: 0.5, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.5, y: 20 }}
            onClick={scrollToTop}
            className="fixed bottom-6 right-6 md:bottom-8 md:right-8 w-10 h-10 md:w-14 md:h-14 bg-linear-to-r from-amber-500 to-amber-600 text-white rounded-xl md:rounded-2xl shadow-xl md:shadow-2xl flex items-center justify-center hover:shadow-amber-500/25 hover:scale-110 transition-all duration-300 z-50 group"
          >
            <FiArrowUp size={18} className="md:hidden group-hover:-translate-y-0.5 transition-transform" />
            <FiArrowUp size={24} className="hidden md:block group-hover:-translate-y-1 transition-transform" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}