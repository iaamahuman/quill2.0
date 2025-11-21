import { TrendingUp, TrendingDown, BarChart3, PieChart, Activity } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { getUserStats, getUserNotes } from "@/lib/api";
import { useMemo } from "react";

function MetricCard({ 
  title, 
  value, 
  change, 
  trend, 
  icon: Icon,
  subtitle 
}: {
  title: string;
  value: string | number;
  change: number;
  trend: "up" | "down";
  icon: React.ElementType;
  subtitle?: string;
}) {
  const isPositive = trend === "up";
  
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <div className="space-y-1">
              <p className="text-2xl font-bold">{value}</p>
              {subtitle && (
                <p className="text-xs text-muted-foreground">{subtitle}</p>
              )}
            </div>
          </div>
          <div className="flex flex-col items-end space-y-2">
            <div className={`p-2 rounded-full ${isPositive ? 'bg-green-100' : 'bg-red-100'}`}>
              <Icon className={`h-4 w-4 ${isPositive ? 'text-green-600' : 'text-red-600'}`} />
            </div>
            <div className="flex items-center space-x-1 text-xs">
              {isPositive ? (
                <TrendingUp className="h-3 w-3 text-green-600" />
              ) : (
                <TrendingDown className="h-3 w-3 text-red-600" />
              )}
              <span className={`font-medium ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
                {change}%
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function SimpleBarChart({ data }: { data: Array<{ month: string; uploads: number; downloads: number; }> }) {
  const maxValue = Math.max(...data.flatMap(d => [d.uploads, d.downloads]));
  
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5" />
          Monthly Activity
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {data.map((item, index) => (
            <div key={index} className="space-y-2">
              <div className="flex justify-between items-center text-sm">
                <span className="font-medium">{item.month}</span>
                <div className="flex gap-4 text-xs">
                  <span className="flex items-center gap-1">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    {item.uploads} uploads
                  </span>
                  <span className="flex items-center gap-1">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    {item.downloads} downloads
                  </span>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex gap-1 h-2">
                  <div 
                    className="bg-blue-500 rounded-sm"
                    style={{ width: `${(item.uploads / maxValue) * 100}%` }}
                  />
                  <div 
                    className="bg-green-500 rounded-sm"
                    style={{ width: `${(item.downloads / maxValue) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

type RatingItem = { rating: number; count: number; percentage: number };
type RatingsShape = { average: number; total: number; distribution: RatingItem[] };

function RatingDistribution({ ratings }: { ratings: RatingsShape }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <PieChart className="h-5 w-5" />
          Rating Distribution
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center pb-4">
          <div className="text-3xl font-bold">{ratings.average}</div>
          <div className="text-sm text-muted-foreground">
            Average rating from {ratings.total} reviews
          </div>
        </div>
        
        <div className="space-y-3">
          {ratings.distribution.map((item) => (
            <div key={item.rating} className="flex items-center gap-3">
              <div className="text-sm font-medium w-6">
                {item.rating}★
              </div>
              <div className="flex-1">
                <Progress value={item.percentage} className="h-2" />
              </div>
              <div className="text-xs text-muted-foreground w-12 text-right">
                {item.count}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

type SubjectItem = { subject: string; uploads: number; percentage: number };

function PopularSubjects({ subjects }: { subjects: SubjectItem[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Popular Subjects</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {subjects.map((subject, index) => (
          <div key={index} className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center text-white text-xs font-bold">
                {subject.subject.charAt(0)}
              </div>
              <div>
                <p className="font-medium text-sm">{subject.subject}</p>
                <p className="text-xs text-muted-foreground">
                  {subject.uploads} notes
                </p>
              </div>
            </div>
            <Badge variant="secondary">{subject.percentage}%</Badge>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function QuickInsights({ insights }: { insights: { icon: React.ElementType; title: string; description: string; color: string }[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Quick Insights</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {insights.map((insight, index) => {
          const Icon = insight.icon;
          return (
            <div key={index} className="flex items-start gap-3">
              <div className={`p-2 rounded-lg ${insight.color}`}>
                <Icon className="h-4 w-4" />
              </div>
              <div className="space-y-1">
                <p className="font-medium text-sm">{insight.title}</p>
                <p className="text-xs text-muted-foreground">
                  {insight.description}
                </p>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

export function DashboardAnalytics() {
  const { data: stats, isLoading: loadingStats } = useQuery({ queryKey: ['/api/user/stats'], queryFn: getUserStats });
  const { data: notes = [], isLoading: loadingNotes } = useQuery({ queryKey: ['/api/user/notes'], queryFn: getUserNotes });

  const isLoading = loadingStats || loadingNotes;

  const monthlyData = useMemo(() => {
    // Build last 6 months buckets
    const now = new Date();
    const months: { month: string; uploads: number; downloads: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const label = d.toLocaleString(undefined, { month: 'short' });
      months.push({ month: label, uploads: 0, downloads: 0 });
    }

    notes.forEach(note => {
      const created = new Date(note.createdAt);
      const idx = months.findIndex(m => created.toLocaleString(undefined, { month: 'short' }) === m.month && created.getFullYear() === new Date().getFullYear());
      if (idx >= 0) {
        months[idx].uploads += 1;
        months[idx].downloads += note.downloads || 0;
      }
    });

    return months;
  }, [notes]);

  const ratings = useMemo(() => {
    const distribution = [5,4,3,2,1].map(r => ({ rating: r, count: 0, percentage: 0 }));
    let totalReviews = 0;
    let totalRating = 0;
    notes.forEach(n => {
      if (n.rating && n.ratingCount) {
        const avg = n.rating;
        // approximate: add ratingCount entries of avg (not exact but gives distribution estimate if individual ratings unavailable)
        totalReviews += n.ratingCount || 0;
        totalRating += (n.rating || 0) * (n.ratingCount || 0);
        // we don't have per-rating counts, so skip distribution filling per-note
      }
    });

    const avgRating = stats?.avgRating ?? (totalReviews > 0 ? Number((totalRating / totalReviews).toFixed(1)) : 0);

    // If notes include explicit per-note ratings breakdown, we could compute distribution; otherwise leave zeros except average
    return {
      average: avgRating,
      total: totalReviews,
      distribution
    };
  }, [notes, stats]);

  const popularSubjects = useMemo(() => {
    const map = new Map<string, number>();
    notes.forEach(n => {
      const s = n.subject || 'Unknown';
      map.set(s, (map.get(s) || 0) + 1);
    });
    const arr = Array.from(map.entries()).map(([subject, uploads]) => ({ subject, uploads }));
    const total = arr.reduce((s, i) => s + i.uploads, 0) || 1;
    return arr.sort((a,b) => b.uploads - a.uploads).slice(0,6).map(s => ({ ...s, percentage: Math.round((s.uploads/total)*100) }));
  }, [notes]);

  const metrics = useMemo(() => ({
    uploads: {
      thisMonth: stats?.thisMonthUploads ?? 0,
      lastMonth: 0,
      trend: 'up' as const,
      change: 0
    },
    downloads: {
      thisMonth: stats?.thisMonthDownloads ?? 0,
      lastMonth: 0,
      trend: 'up' as const,
      change: 0
    },
    views: {
      thisMonth: stats?.totalViews ?? 0,
      lastMonth: 0,
      trend: 'up' as const,
      change: 0
    }
  }), [stats]);

  const insights = useMemo(() => {
    return [
      {
        icon: TrendingUp,
        title: "Growing Popularity",
        description: `Your notes received ${metrics.views.thisMonth} views this month`,
        color: "text-green-600 bg-green-50"
      },
      {
        icon: Activity,
        title: "High Engagement",
        description: `Average rating ${ratings.average} from ${ratings.total} reviews`,
        color: "text-blue-600 bg-blue-50"
      },
      {
        icon: BarChart3,
        title: "Top Subject",
        description: `${popularSubjects[0]?.subject || '—'} is your most uploaded subject`,
        color: "text-purple-600 bg-purple-50"
      }
    ];
  }, [metrics, ratings, popularSubjects]);

  return (
    <div className="space-y-6">
      {/* Metrics Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MetricCard
          title="Monthly Uploads"
          value={metrics.uploads.thisMonth}
          change={metrics.uploads.change}
          trend={metrics.uploads.trend}
          icon={TrendingUp}
          subtitle={`${metrics.uploads.change}% from last month`}
        />
        <MetricCard
          title="Monthly Downloads"
          value={metrics.downloads.thisMonth.toLocaleString()}
          change={metrics.downloads.change}
          trend={metrics.downloads.trend}
          icon={Activity}
          subtitle="Total this month"
        />
        <MetricCard
          title="Monthly Views"
          value={metrics.views.thisMonth.toLocaleString()}
          change={metrics.views.change}
          trend={metrics.views.trend}
          icon={BarChart3}
          subtitle="Unique views"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SimpleBarChart data={monthlyData} />
        <RatingDistribution ratings={ratings} />
      </div>

      {/* Additional Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PopularSubjects subjects={popularSubjects} />
        <QuickInsights insights={insights} />
      </div>
    </div>
  );
}
