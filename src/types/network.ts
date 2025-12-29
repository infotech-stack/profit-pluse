

export interface TreeNodeProps {
  member: Member;
  allMembers: Member[];
  depth: number;
}


export interface Member {
  stats: any;
  id: string;
  user_id: string;
  name: string;
  email: string;
  parent_id: string | null;
  parent_name: string | null;
  position: 'left' | 'right' | null;
  created_at: string | null;
  role: string;
  isDirect: boolean;
  teamCount: number;
  level: number;
  isRootUser: boolean;
  is_admin: boolean;
  business_value: number;
  commission_value: number;
}

export interface Network {
  summary: any;
  id: string;
  root_parent_id: string;
  root_parent_name: string;
  root_parent_email: string;
  root_parent_total_count: number;
  members: Member[];
}

export interface NetworkStats {
  totalNetworks: number;
  totalMembers: number;
  leftLegTotal: number;
  rightLegTotal: number;
  directReferrals: number;
  totalBusinessValue: number;
  totalCommissionValue: number;
}

export type ViewMode = 'tree' | 'list' | 'grid';
// export type ViewMode = 'tree' | 'list';