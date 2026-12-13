"use client";

import { API_BACKEND_URL } from "@/config";
import { useAuth } from "@clerk/nextjs";
import axios from "axios";
import { useCallback, useEffect, useState } from "react";

interface Website {
  id: string;
  url: string;
  ticks: {
    id: string;
    createdAt: string;
    status: string;
    latency: number;
  }[];
}

export function useWebsites() {
  const { getToken, isLoaded, isSignedIn } = useAuth();

  const [websites, setWebsites] = useState<Website[]>([]);

  const refreshWebsites = useCallback(async () => {
    if (!isLoaded || !isSignedIn) return;

    try {
      const token = await getToken();

      if (!token) return;

      const response = await axios.get(`${API_BACKEND_URL}/api/v1/websites`, {
        headers: {
          Authorization: token,
        },
      });

      setWebsites(response.data.websites);
    } catch (error) {
      if (axios.isAxiosError(error)) {
        console.warn(
          "Website fetch failed:",
          error.response?.status,
          error.message,
        );
      } else {
        console.warn("Unable to load websites");
      }
    }
  }, [getToken, isLoaded, isSignedIn]);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) {
      setWebsites([]);
      return;
    }

    refreshWebsites();

    const interval = setInterval(() => {
      refreshWebsites();
    }, 60000);

    return () => clearInterval(interval);
  }, [isLoaded, isSignedIn, refreshWebsites]);

  return {
    websites,
    refreshWebsites,
  };
}
