import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { X, Filter, Search, Tag, Users, GitBranch } from 'lucide-react';

export interface FilterOptions {
  tags: string[];
  version: string;
  team: string;
  searchQuery: string;
}

interface FilterPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyFilters: (filters: FilterOptions) => void;
  onClearFilters: () => void;
  currentFilters: FilterOptions;
  availableTags?: string[];
  availableTeams?: string[];
  availableVersions?: string[];
}

export const FilterPanel: React.FC<FilterPanelProps> = ({
  isOpen,
  onClose,
  onApplyFilters,
  onClearFilters,
  currentFilters,
  availableTags = [],
  availableTeams = [],
  availableVersions = []
}) => {
  const [filters, setFilters] = useState<FilterOptions>(currentFilters);
  const [newTag, setNewTag] = useState('');

  useEffect(() => {
    setFilters(currentFilters);
  }, [currentFilters]);

  const handleAddTag = () => {
    if (newTag.trim() && !filters.tags.includes(newTag.trim())) {
      setFilters(prev => ({
        ...prev,
        tags: [...prev.tags, newTag.trim()]
      }));
      setNewTag('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setFilters(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const handleApplyFilters = () => {
    onApplyFilters(filters);
    onClose();
  };

  const handleClearFilters = () => {
    const emptyFilters: FilterOptions = {
      tags: [],
      version: '',
      team: '',
      searchQuery: ''
    };
    setFilters(emptyFilters);
    onClearFilters();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <Card className="w-full max-w-md mx-4">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Filter className="w-5 h-5" />
              <CardTitle>필터</CardTitle>
            </div>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>
          <CardDescription>
            문서를 필터링할 조건을 선택하세요
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Search */}
          <div>
            <Label htmlFor="search" className="flex items-center gap-2">
              <Search className="w-4 h-4" />
              검색어
            </Label>
            <Input
              id="search"
              value={filters.searchQuery}
              onChange={(e) => setFilters(prev => ({ ...prev, searchQuery: e.target.value }))}
              placeholder="문서 제목이나 내용으로 검색..."
              className="mt-1"
            />
          </div>

          {/* Tags */}
          <div>
            <Label className="flex items-center gap-2">
              <Tag className="w-4 h-4" />
              태그
            </Label>
            <div className="flex gap-2 mt-1">
              <Input
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                placeholder="태그 입력"
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
              />
              <Button type="button" onClick={handleAddTag} disabled={!newTag.trim()}>
                추가
              </Button>
            </div>
            {filters.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {filters.tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="flex items-center gap-1">
                    {tag}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      className="ml-1 hover:text-red-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
            {availableTags.length > 0 && (
              <div className="mt-2">
                <Label className="text-sm text-gray-600">사용 가능한 태그:</Label>
                <div className="flex flex-wrap gap-1 mt-1">
                  {availableTags.slice(0, 10).map((tag) => (
                    <Badge
                      key={tag}
                      variant="outline"
                      className="cursor-pointer hover:bg-gray-100"
                      onClick={() => {
                        if (!filters.tags.includes(tag)) {
                          setFilters(prev => ({ ...prev, tags: [...prev.tags, tag] }));
                        }
                      }}
                    >
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Version */}
          <div>
            <Label htmlFor="version" className="flex items-center gap-2">
              <GitBranch className="w-4 h-4" />
              버전
            </Label>
            <Select value={filters.version} onValueChange={(value) => setFilters(prev => ({ ...prev, version: value }))}>
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="버전 선택" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">모든 버전</SelectItem>
                {availableVersions.map((version) => (
                  <SelectItem key={version} value={version}>
                    {version}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Team */}
          <div>
            <Label htmlFor="team" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              팀
            </Label>
            <Select value={filters.team} onValueChange={(value) => setFilters(prev => ({ ...prev, team: value }))}>
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="팀 선택" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">모든 팀</SelectItem>
                {availableTeams.map((team) => (
                  <SelectItem key={team} value={team}>
                    {team}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-4">
            <Button onClick={handleApplyFilters} className="flex-1">
              필터 적용
            </Button>
            <Button variant="outline" onClick={handleClearFilters}>
              초기화
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}; 