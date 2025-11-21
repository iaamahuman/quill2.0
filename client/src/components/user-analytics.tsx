import { useQuery } from "@tanstack/react-query";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, LineChart, Line, PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { TrendingUp, Download, Eye, Star, Users, BookOpen, Calendar, Award } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/contexts/auth-context";

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

interface UserAnalyticsProps {
  className?: string;
}

import {
  getUserStats,
  getUserNotes,
  getUserProfile,
  getUserBookmarks,
} from "@/lib/api";

export function UserAnalytics({ className = "" }: UserAnalyticsProps) {
  const { user } = useAuth();

  const statsQuery = useQuery({
    queryKey: ["userStats"],
    queryFn: getUserStats,
  });
  const notesQuery = useQuery({
    queryKey: ["userNotes"],
    queryFn: getUserNotes,
  });
  const profileQuery = useQuery({
    queryKey: ["userProfile"],
    queryFn: getUserProfile,
  });

  // You can add more queries for bookmarks, comments, etc. as needed

  // Loading and error states
  if (statsQuery.isLoading || notesQuery.isLoading || profileQuery.isLoading) {
    return <div className={className}><Card><CardContent>Loading analytics...</CardContent></Card></div>;
  }
  if (statsQuery.isError || notesQuery.isError || profileQuery.isError) {
    return <div className={className}><Card><CardContent>Error loading analytics.</CardContent></Card></div>;
  }

  const stats = statsQuery.data;
  const notes = notesQuery.data;
  const profile = profileQuery.data;

  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  if (!user) {
    return (
      <div className={className}>
        <Card>
          <CardContent className="flex items-center justify-center h-64">
            <p className="text-gray-500">Please sign in to view your analytics</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Overview Stats (real data) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Notes</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{notes?.length ?? 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Downloads</CardTitle>
            <Download className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.thisMonthDownloads ?? 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Views</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalViews ?? 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Rating</CardTitle>
            <Star className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.avgRating ? `${stats.avgRating}/5` : 'N/A'}</div>
            <div className="flex items-center space-x-1 mt-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`h-3 w-3 ${
                    stats?.avgRating && star <= Math.round(stats.avgRating)
                      ? 'fill-yellow-400 text-yellow-400'
                      : 'text-gray-300'
                  }`}
                />
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Followers</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{profile?.followersCount ?? 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Reputation Score</CardTitle>
            <Award className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{profile?.reputation ?? 0}</div>
            <Progress value={profile?.reputation ? Math.min(profile.reputation, 100) : 0} className="mt-2" />
            <p className="text-xs text-muted-foreground mt-1">{profile?.reputation ? `${profile.reputation}% to next level` : 'No reputation yet'}</p>
          </CardContent>
        </Card>
      </div>

      {/* You can add more analytics sections here using real data */}

      {/* You can add a real recent activity section here if your API supports it */}

      {/* Achievement Badges */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Award className="h-5 w-5" />
            Your Achievements
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl mb-2">🏆</div>
              <p className="text-sm font-medium">Top Contributor</p>
              <p className="text-xs text-gray-500">100+ downloads</p>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl mb-2">⭐</div>
              <p className="text-sm font-medium">Highly Rated</p>
              <p className="text-xs text-gray-500">4.5+ avg rating</p>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl mb-2">📚</div>
              <p className="text-sm font-medium">Knowledge Sharer</p>
              <p className="text-xs text-gray-500">25+ notes uploaded</p>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl mb-2">👥</div>
              <p className="text-sm font-medium">Community Builder</p>
              <p className="text-xs text-gray-500">50+ followers</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}