import React, { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { IceCreamBowl, Search, Menu, X, User, LogOut, ShieldCheck, Trash2, Ban } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { apiRequest } from '@/lib/queryClient';
import DeleteAccountDialog from '@/components/delete-account-dialog';
import BlockedUsersDialog from '@/components/blocked-users-dialog';

export default function Header() {
  const [location, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [blockedDialogOpen, setBlockedDialogOpen] = useState(false);
  const { user, logoutMutation } = useAuth();
  
  // Check if user is admin
  React.useEffect(() => {
    if (user) {
      const checkAdmin = async () => {
        try {
          const res = await apiRequest('GET', '/api/admin/check');
          const data = await res.json();
          setIsAdmin(data.isAdmin);
        } catch (error) {
          console.error('Error checking admin status:', error);
        }
      };
      
      checkAdmin();
    } else {
      setIsAdmin(false);
    }
  }, [user]);
  
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setLocation(`/?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };
  
  const handleLogout = () => {
    logoutMutation.mutate();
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
          <Link href="/" className="flex items-center">
            <div className="text-primary mr-2">
              <IceCreamBowl className="h-8 w-8" />
            </div>
            <h1 className="font-heading font-bold text-2xl tracking-tight">
              Phở<span className="text-secondary">Nomenon</span>
            </h1>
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
            <Link key={item.name} href={item.href} className="text-neutral-dark hover:text-primary font-medium transition-colors">
              {item.name}
            </Link>
          ))}
          
          {user ? (
            <>
              <Link href="/restaurants/1/review" className="bg-primary hover:bg-primary-dark text-white font-medium px-4 py-2 rounded-full transition-colors">
                <span className="mr-1">+</span> Add Review
              </Link>
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-primary/10 text-primary">
                        {user.username.substring(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <div className="flex items-center justify-start gap-2 p-2">
                    <div className="flex flex-col space-y-1 leading-none">
                      <p className="font-medium">{user.username}</p>
                      <p className="w-[200px] truncate text-sm text-muted-foreground">
                        {user.email}
                      </p>
                    </div>
                  </div>
                  
                  {isAdmin && (
                    <Link href="/admin">
                      <DropdownMenuItem className="cursor-pointer">
                        <ShieldCheck className="mr-2 h-4 w-4" />
                        <span>Admin Dashboard</span>
                      </DropdownMenuItem>
                    </Link>
                  )}
                  
                  <DropdownMenuItem className="cursor-pointer" onSelect={() => setBlockedDialogOpen(true)}>
                    <Ban className="mr-2 h-4 w-4" />
                    <span>Blocked users</span>
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    className="cursor-pointer text-red-600 focus:text-red-600"
                    onClick={handleLogout}
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                  </DropdownMenuItem>

                  {!isAdmin && (
                    <DropdownMenuItem
                      className="cursor-pointer text-red-600 focus:text-red-600"
                      onSelect={() => setDeleteDialogOpen(true)}
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      <span>Delete account</span>
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
              <DeleteAccountDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen} />
              <BlockedUsersDialog open={blockedDialogOpen} onOpenChange={setBlockedDialogOpen} />
            </>
          ) : (
            <Link href="/auth" className="bg-primary hover:bg-primary-dark text-white font-medium px-4 py-2 rounded-full transition-colors">
              <User className="h-4 w-4 mr-2 inline" />
              Sign In
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
