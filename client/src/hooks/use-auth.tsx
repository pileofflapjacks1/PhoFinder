import { createContext, ReactNode, useContext, useEffect } from "react";
import {
  useQuery,
  useMutation,
  UseMutationResult,
} from "@tanstack/react-query";
import { User, InsertUser } from "@shared/schema";
import { getQueryFn, apiRequest, queryClient, invalidateReviewLists } from "../lib/queryClient";
import { setAuthToken } from "../lib/auth-token";
import * as push from "../lib/push";

// In the iPhone app, login and registration also return a token: store it and
// keep it out of the cached user object.
async function readUser(res: Response): Promise<User> {
  const { token, ...user } = await res.json();
  if (token) await setAuthToken(token);
  return user;
}
import { useToast } from "@/hooks/use-toast";

type AuthContextType = {
  user: User | null;
  isLoading: boolean;
  error: Error | null;
  loginMutation: UseMutationResult<User, Error, LoginData>;
  logoutMutation: UseMutationResult<void, Error, void>;
  registerMutation: UseMutationResult<User, Error, RegisterData>;
  deleteAccountMutation: UseMutationResult<void, Error, string>;
};

type LoginData = {
  email: string;
  password: string;
};

type RegisterData = {
  username: string;
  email: string;
  password: string;
  acceptTerms: boolean;
};

export const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();
  const {
    data: user,
    error,
    isLoading,
  } = useQuery<User | undefined, Error>({
    queryKey: ["/api/user"],
    queryFn: getQueryFn({ on401: "returnNull" }),
  });

  // Register this device for notifications whenever someone is logged in.
  useEffect(() => {
    if (user) push.onLogin();
  }, [user?.id]);

  const loginMutation = useMutation({
    mutationFn: async (credentials: LoginData) => {
      const res = await apiRequest("POST", "/api/login", credentials);
      return readUser(res);
    },
    onSuccess: (user: User) => {
      queryClient.setQueryData(["/api/user"], user);
      invalidateReviewLists();
      toast({
        title: "Login successful",
        description: `Welcome back, ${user.username}!`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Login failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (credentials: RegisterData) => {
      const res = await apiRequest("POST", "/api/register", credentials);
      return readUser(res);
    },
    onSuccess: (user: User) => {
      queryClient.setQueryData(["/api/user"], user);
      invalidateReviewLists();
      toast({
        title: "Registration successful",
        description: `Welcome, ${user.username}!`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Registration failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      try {
        await push.onLogout();
        await apiRequest("POST", "/api/logout");
      } finally {
        await setAuthToken(null);
      }
    },
    onSuccess: () => {
      queryClient.setQueryData(["/api/user"], null);
      invalidateReviewLists();
      toast({
        title: "Logout successful",
        description: "You have been logged out.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Logout failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteAccountMutation = useMutation({
    mutationFn: async (password: string) => {
      await apiRequest("DELETE", "/api/user", { password });
      await setAuthToken(null);
    },
    onSuccess: () => {
      queryClient.setQueryData(["/api/user"], null);
      // The user's reviews are gone, so refresh ratings and review lists.
      queryClient.invalidateQueries();
      toast({
        title: "Account deleted",
        description: "Your account and reviews have been removed.",
      });
    },
  });

  return (
    <AuthContext.Provider
      value={{
        user: user ?? null,
        isLoading,
        error,
        loginMutation,
        logoutMutation,
        registerMutation,
        deleteAccountMutation,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}