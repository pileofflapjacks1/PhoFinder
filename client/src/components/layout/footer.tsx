import React from 'react';
import { Link } from 'wouter';
import { IceCreamBowl } from 'lucide-react';

const contactEmail = import.meta.env.VITE_CONTACT_EMAIL as string | undefined;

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
          </div>
          
          <div>
            <h3 className="font-heading font-bold text-lg mb-4">Explore</h3>
            <ul className="space-y-2">
              <li><Link href="/" className="text-neutral-medium hover:text-white transition-colors">Home</Link></li>
              <li><Link href="/?sort=rating" className="text-neutral-medium hover:text-white transition-colors">Top Rated</Link></li>
              <li><Link href="/?nearby=true" className="text-neutral-medium hover:text-white transition-colors">Near Me</Link></li>
              <li><Link href="/restaurants/1/review" className="text-neutral-medium hover:text-white transition-colors">Write a Review</Link></li>
            </ul>
          </div>
          
          <div>
            <h3 className="font-heading font-bold text-lg mb-4">Help</h3>
            <ul className="space-y-2">
              <li><Link href="/support" className="text-neutral-medium hover:text-white transition-colors">Support</Link></li>
              {contactEmail && (
                <li><a href={`mailto:${contactEmail}`} className="text-neutral-medium hover:text-white transition-colors">Contact Us</a></li>
              )}
              <li><Link href="/terms" className="text-neutral-medium hover:text-white transition-colors">Terms of Use</Link></li>
              <li><Link href="/privacy" className="text-neutral-medium hover:text-white transition-colors">Privacy Policy</Link></li>
            </ul>
          </div>
        </div>
        
        <div className="border-t border-neutral-medium mt-8 pt-8 text-center text-neutral-medium">
          <p>&copy; {new Date().getFullYear()} PhởNomenon. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
