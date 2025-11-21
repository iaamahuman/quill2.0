import { useState } from "react";
import { Search, Filter, X, Calendar, User, BookOpen, Star, Download } from "lucide-react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { DatePicker } from "@/components/ui/date-picker";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export interface EnhancedSearchProps {
  initialFilters?: Partial<SearchFilters>;
  onSearch: (filters: SearchFilters) => void;
  className?: string;
}

const defaultFilters: SearchFilters = {
  query: "",
  subjects: [],
  fileTypes: [],
  dateRange: {},
  minRating: 0,
  minDownloads: 0,
  sortBy: "relevance",
  sortOrder: "desc",
  uploader: undefined,
};

const subjects = [
  "Math",
  "Physics",
  "Biology",
  "Chemistry",
  "Computer Science",
  "History",
  "Literature",
  "Economics",
];

const fileTypes = [
  { value: "pdf", label: "PDF", icon: "📄" },
  { value: "txt", label: "Text", icon: "📝" },
  { value: "docx", label: "Word", icon: "📃" },
  { value: "pptx", label: "PowerPoint", icon: "📊" },
];

const sortOptions = [
  { value: "relevance", label: "Relevance" },
  { value: "date", label: "Date" },
  { value: "rating", label: "Rating" },
  { value: "downloads", label: "Downloads" },
  { value: "title", label: "Title" },
];

export interface SearchFilters {
  query: string;
  subjects: string[];
  fileTypes: string[];
  dateRange: {
    from?: Date;
    to?: Date;
  };
  minRating: number;
  minDownloads: number;
  sortBy: "relevance" | "date" | "rating" | "downloads" | "title";
  sortOrder: "asc" | "desc";
  uploader?: string;
}
export function EnhancedSearch({ initialFilters = {}, onSearch, className }: EnhancedSearchProps) {
  const [filters, setFilters] = useState<SearchFilters>({
    ...defaultFilters,
    ...initialFilters,
  });
  const [isOpen, setIsOpen] = useState<boolean>(false);

  const updateFilter = <K extends keyof SearchFilters>(key: K, value: SearchFilters[K]) => {
    setFilters((prev: SearchFilters) => ({ ...prev, [key]: value }));
  };

  const handleSearch = () => {
    onSearch(filters);
    setIsOpen(false);
  };

  const clearFilters = () => {
    setFilters(defaultFilters);
  };

  const toggleSubject = (subject: string) => {
    const newSubjects = filters.subjects.includes(subject)
      ? filters.subjects.filter((s: string) => s !== subject)
      : [...filters.subjects, subject];
    updateFilter("subjects", newSubjects);
  };

  const toggleFileType = (fileType: string) => {
    const newFileTypes = filters.fileTypes.includes(fileType)
      ? filters.fileTypes.filter((t: string) => t !== fileType)
      : [...filters.fileTypes, fileType];
    updateFilter("fileTypes", newFileTypes);
  };

  const activeFiltersCount =
    filters.subjects.length +
    filters.fileTypes.length +
    (filters.dateRange.from || filters.dateRange.to ? 1 : 0) +
    (filters.minRating > 0 ? 1 : 0) +
    (filters.minDownloads > 0 ? 1 : 0) +
    (filters.uploader ? 1 : 0);

  // ...existing JSX code...

    return (
      <div className={cn("flex gap-2 flex-col", className)}>
        {/* Main Search Input */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            type="text"
            placeholder="Search notes by title, subject, or content..."
            value={filters.query}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateFilter("query", e.target.value)}
            onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => e.key === "Enter" && handleSearch()}
            className="w-full pl-10 pr-4"
            data-testid="search-input"
          />
        </div>

        {/* Quick Sort */}
        <Select
          value={filters.sortBy}
          onValueChange={(value: string) => updateFilter("sortBy", value as SearchFilters["sortBy"])}
        >
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {sortOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Advanced Filters */}
        <Popover open={isOpen} onOpenChange={setIsOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="flex items-center gap-2">
              <Filter className="h-4 w-4" />
              Filters
              {activeFiltersCount > 0 && (
                <Badge variant="secondary" className="ml-1 h-5 min-w-5 text-xs">
                  {activeFiltersCount}
                </Badge>
              )}
              <ChevronDown className={`h-3 w-3 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="max-w-2xl w-full p-6">
            {filters.minDownloads > 0 && (
              <Badge variant="secondary" className="text-xs">
                Downloads: {filters.minDownloads}+
                <button
                  onClick={() => updateFilter('minDownloads', 0)}
                  className="ml-1 hover:bg-gray-300 rounded-full p-0.5"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            )}
            {filters.uploader && (
              <Badge variant="secondary" className="text-xs">
                Uploader: {filters.uploader}
                <button
                  onClick={() => updateFilter('uploader', undefined)}
                  className="ml-1 hover:bg-gray-300 rounded-full p-0.5"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            )}

            <Separator />

            {/* Downloads Filter */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">Minimum Downloads</Label>
                <div className="flex items-center gap-1">
                  <Download className="h-4 w-4 text-blue-600" />
                  <span className="text-sm">{filters.minDownloads}</span>
                </div>
              </div>
              <Slider
                value={[filters.minDownloads]}
                onValueChange={(value) => updateFilter("minDownloads", value[0])}
                max={1000}
                min={0}
                step={10}
                className="w-full"
              />

            <Separator />

            {/* Uploader */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Uploader</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  type="text"
                  placeholder="Search by uploader..."
                  value={filters.uploader || ""}
                  onChange={(e) => updateFilter("uploader", e.target.value || undefined)}
                  className="pl-10"
                />
              </div>
            </div>

            <Separator />

            {/* Sort Order */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Sort Order</Label>
              <div className="flex gap-2">
                <Button
                  variant={filters.sortOrder === "desc" ? "default" : "outline"}
                  size="sm"
                  onClick={() => updateFilter("sortOrder", "desc")}
                  className="flex-1"
                >
                  Descending
                </Button>
                <Button
                  variant={filters.sortOrder === "asc" ? "default" : "outline"}
                  size="sm"
                  onClick={() => updateFilter("sortOrder", "asc")}
                  className="flex-1"
                >
                  Ascending
                </Button>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-4">
              <Button onClick={handleSearch} className="flex-1">
                <Search className="h-4 w-4 mr-2" />
                Search
              </Button>
              <Button variant="outline" onClick={() => setIsOpen(false)}>
                Cancel
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
