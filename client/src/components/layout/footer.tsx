import React from 'react';
import { Link } from 'wouter';
import { IceCreamBowl, Facebook, Twitter, Instagram, Linkedin } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-neutral-dark text-white py-12">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <div>
            <h3 className="font-heading font-bold text-lg mb-4 flex items-center">
              <IceCreamBowl className="h-5 w-5 mr-2" />
              PhởNomenon
            </h3>
            <p className="text-neutral-medium mb-4">
              Finding and rating authentic Vietnamese pho across the city.
            </p>
            <div className="flex space-x-4">
              <a href="#" className="text-white hover:text-primary transition-colors">
                <Facebook size={18} />
              </a>
              <a href="#" className="text-white hover:text-primary transition-colors">
                <Twitter size={18} />
              </a>
              <a href="#" className="text-white hover:text-primary transition-colors">
                <Instagram size={18} />
              </a>
              <a href="#" className="text-white hover:text-primary transition-colors">
                <Linkedin size={18} />
              </a>
            </div>
          </div>
          
          <div>
            <h3 className="font-heading font-bold text-lg mb-4">Explore</h3>
            <ul className="space-y-2">
              <li><Link href="/" className="text-neutral-medium hover:text-white transition-colors">Home</Link></li>
              <li><Link href="/?sort=rating" className="text-neutral-medium hover:text-white transition-colors">Top Rated</Link></li>
              <li><Link href="/?nearby=true" className="text-neutral-medium hover:text-white transition-colors">Near Me</Link></li>
              <li><Link href="/terms" className="text-neutral-medium hover:text-white transition-colors">Terms of Use</Link></li>
              <li><Link href="/restaurants/1/review" className="text-neutral-medium hover:text-white transition-colors">Write a Review</Link></li>
              <li><a href="#" className="text-neutral-medium hover:text-white transition-colors">Restaurant Owners</a></li>
            </ul>
          </div>
          
          <div>
            <h3 className="font-heading font-bold text-lg mb-4">About</h3>
            <ul className="space-y-2">
              <li><a href="#" className="text-neutral-medium hover:text-white transition-colors">About Us</a></li>
              <li><a href="#" className="text-neutral-medium hover:text-white transition-colors">How It Works</a></li>
              <li><a href="#" className="text-neutral-medium hover:text-white transition-colors">Careers</a></li>
              <li><a href="#" className="text-neutral-medium hover:text-white transition-colors">Press</a></li>
              <li><a href="#" className="text-neutral-medium hover:text-white transition-colors">Contact Us</a></li>
            </ul>
          </div>
        </div>
        
        <div className="border-t border-neutral-medium mt-8 pt-8 text-center text-neutral-medium">
          <p>&copy; {new Date().getFullYear()} PhởNomenon. All rights reserved.</p>
          <div className="flex justify-center space-x-4 mt-4">
            <Link href="/privacy" className="text-neutral-medium hover:text-white transition-colors">Privacy Policy</Link>
            <Link href="/terms" className="text-neutral-medium hover:text-white transition-colors">Terms of Use</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
