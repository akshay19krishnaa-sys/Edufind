import { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

const FavoritesContext = createContext(null);

export function FavoritesProvider({ children }) {
  const { student, token, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [favoriteIds, setFavoriteIds] = useState(() => new Set());
  const [favoritesList, setFavoritesList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [actionPendingId, setActionPendingId] = useState(null);

  // Fetch full list of favorited institutes
  const fetchFavorites = useCallback(async () => {
    if (!isAuthenticated || !token || !student) {
      setFavoriteIds(new Set());
      setFavoritesList([]);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/favorites`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || `Failed to fetch favorites (${res.status})`);
      }

      const data = await res.json();
      const institutes = Array.isArray(data.institutes) ? data.institutes : [];
      setFavoritesList(institutes);
      setFavoriteIds(new Set(institutes.map((inst) => (inst._id || inst).toString())));
    } catch (err) {
      console.error("Failed to load favorites:", err);
      setError(err.message || "Failed to load favorites");
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, token, student]);

  // Sync favorites when authentication status changes
  useEffect(() => {
    fetchFavorites();
  }, [fetchFavorites]);

  // Check if an institute is favorited in O(1)
  const isFavorite = useCallback(
    (instituteId) => {
      if (!instituteId) return false;
      return favoriteIds.has(instituteId.toString());
    },
    [favoriteIds]
  );

  // Toggle favorite with optimistic updates and graceful unauthorized handling
  const toggleFavorite = useCallback(
    async (instituteOrId, customReturnUrl) => {
      const instId = typeof instituteOrId === "object" ? instituteOrId._id : instituteOrId;
      if (!instId) return { success: false, message: "Invalid institute" };

      // Requirement 10: Handle unauthorized users with an appropriate login prompt / redirect
      if (!isAuthenticated || !token || !student) {
        const confirmLogin = window.confirm(
          "You must be signed in with a student account to save institutes to your favorites.\n\nWould you like to sign in now?"
        );
        if (confirmLogin) {
          const returnPath = customReturnUrl || location.pathname;
          navigate("/login", { state: { returnUrl: returnPath } });
        }
        return { success: false, unauthorized: true };
      }

      const idStr = instId.toString();
      const currentlyFav = favoriteIds.has(idStr);
      setActionPendingId(idStr);

      // Snapshot previous state for rollback
      const prevIds = new Set(favoriteIds);
      const prevList = [...favoritesList];

      // Optimistic update
      if (currentlyFav) {
        const nextIds = new Set(favoriteIds);
        nextIds.delete(idStr);
        setFavoriteIds(nextIds);
        setFavoritesList(prevList.filter((inst) => (inst._id || inst).toString() !== idStr));
      } else {
        const nextIds = new Set(favoriteIds);
        nextIds.add(idStr);
        setFavoriteIds(nextIds);
        if (typeof instituteOrId === "object" && instituteOrId._id) {
          setFavoritesList([instituteOrId, ...prevList]);
        }
      }

      try {
        const endpoint = `${API_BASE}/api/favorites/${idStr}`;
        const method = currentlyFav ? "DELETE" : "POST";

        const res = await fetch(endpoint, {
          method,
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          throw new Error(data.message || `Request failed with status ${res.status}`);
        }

        // If newly added and server returned populated institute, ensure full record in list
        if (!currentlyFav && data.institute) {
          setFavoritesList((prev) => {
            const filtered = prev.filter((item) => (item._id || item).toString() !== idStr);
            return [data.institute, ...filtered];
          });
        }

        return {
          success: true,
          isFavorite: !currentlyFav,
          message: currentlyFav ? "Removed from favorites" : "Added to favorites",
        };
      } catch (err) {
        // Rollback optimistic update
        setFavoriteIds(prevIds);
        setFavoritesList(prevList);
        alert(err.message || "Failed to update favorites. Please try again.");
        return { success: false, error: err.message };
      } finally {
        setActionPendingId(null);
      }
    },
    [isAuthenticated, token, student, favoriteIds, favoritesList, navigate, location.pathname]
  );

  const value = useMemo(
    () => ({
      favoritesList,
      favoriteIds,
      loading,
      error,
      actionPendingId,
      isFavorite,
      toggleFavorite,
      refreshFavorites: fetchFavorites,
    }),
    [favoritesList, favoriteIds, loading, error, actionPendingId, isFavorite, toggleFavorite, fetchFavorites]
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites() {
  const context = useContext(FavoritesContext);
  if (!context) {
    throw new Error("useFavorites must be used within a FavoritesProvider");
  }
  return context;
}

