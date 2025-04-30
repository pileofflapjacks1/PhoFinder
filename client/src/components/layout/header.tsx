import React, { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { IceCreamBowl, Search, Menu, X } from 'lucide-react';

export default function Header() {
  const [location, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setLocation(`/?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };
  
  const navigation = [
    { name: 'Home', href: '/' },
    { name: 'Top Rated', href: '/?sort=rating' },
    { name: 'Near Me', href: '/?nearby=true' },
  ];
  
  return (
    <header className="bg-white shadow-md">
      <div className="container mx-auto px-4 py-3 flex flex-col md:flex-row items-center justify-between">
        <div className="flex items-center mb-3 md:mb-0">
          <Link href="/">
            <a className="flex items-center">
              <div className="text-primary mr-2">
                <IceCreamBowl className="h-8 w-8" />
              </div>
              <h1 className="font-heading font-bold text-2xl tracking-tight">
                Phở<span className="text-secondary">Nomenon</span>
              </h1>
            </a>
          </Link>
        </div>
        
        {/* Mobile menu button */}
        <div className="md:hidden absolute right-4 top-4">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          >
            {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </Button>
        </div>
        
        <div className={`w-full md:w-auto mb-3 md:mb-0 ${menuOpen ? 'block' : 'hidden md:block'}`}>
          <form onSubmit={handleSearch} className="relative">
            <Input
              type="text"
              className="w-full md:w-64 px-4 py-2 rounded-full"
              placeholder="Search for pho restaurants..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <Button 
              type="submit"
              variant="ghost" 
              size="icon" 
              className="absolute right-1 top-1/2 transform -translate-y-1/2"
            >
              <Search className="h-5 w-5" />
            </Button>
          </form>
        </div>
        
        <nav className={`flex flex-col md:flex-row items-center space-y-3 md:space-y-0 md:space-x-6 w-full md:w-auto ${menuOpen ? 'block' : 'hidden md:flex'}`}>
          {navigation.map((item) => (
            <Link key={item.name} href={item.href}>
              <a className="text-neutral-dark hover:text-primary font-medium transition-colors">
                {item.name}
              </a>
            </Link>
          ))}
          <Link href="/restaurants/1/review">
            <a className="bg-primary hover:bg-primary-dark text-white font-medium px-4 py-2 rounded-full transition-colors">
              <span className="mr-1">+</span> Add Review
            </a>
          </Link>
        </nav>
      </div>
    </header>
  );
}
