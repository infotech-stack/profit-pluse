import { 
  FiUsers, 
  FiList,
  FiLayers,
  FiArrowRight 
} from 'react-icons/fi';

import { GoGitMerge } from 'react-icons/go';

export const NETWORK_STATS_CONFIG = [
  {
    id: 'total-networks',
    title: 'Total Networks',
    value: (stats: any) => stats.totalNetworks,
    icon: FiLayers,
    color: 'emerald' as const,
    trend: 12
  },
  {
    id: 'total-members',
    title: 'Total Members',
    value: (stats: any) => stats.totalMembers,
    icon: FiUsers,
    color: 'slate' as const,
    trend: 8
  },
  {
    id: 'left-volume',
    title: 'Left Volume',
    value: (stats: any) => stats.leftLegTotal,
    icon: FiArrowRight,
    color: 'emerald' as const,
    trend: 15
  },
  {
    id: 'right-volume',
    title: 'Right Volume',
    value: (stats: any) => stats.rightLegTotal,
    icon: FiArrowRight,
    color: 'amber' as const,
    trend: 5
  }
] as const;

export const VIEW_MODE_OPTIONS = [
  { value: 'tree' as const, label: 'Tree', icon: GoGitMerge },
  { value: 'list' as const, label: 'List', icon: FiList }
] as const;

export const TABLE_HEADERS = [
  { key: 'member', label: 'Member', className: 'w-1/4' },
  { key: 'networkRoot', label: 'Network Root', className: 'w-1/6' },
  { key: 'parent', label: 'Parent', className: 'w-1/6' },
  { key: 'position', label: 'Position', className: 'w-24 text-center' },
  { key: 'level', label: 'Level', className: 'w-20 text-center' },
  { key: 'type', label: 'Type', className: 'w-24 text-center' },
  { key: 'joinDate', label: 'Join Date', className: 'w-32' }
] as const;