// app/admin/components/networkListView.tsx - UPDATED
import { FiTrendingUp, FiDollarSign, FiAward, FiUsers, FiMail, FiPhone } from 'react-icons/fi';
import { FaMedal, FaCrown } from 'react-icons/fa';

interface NetworkListViewProps {
  members: any[];
}

export function NetworkListView({ members }: NetworkListViewProps) {
  if (members.length === 0) {
    return (
      <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-slate-300">
        <p className="text-slate-500">No members found</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-lg">
      <div className="overflow-x-auto">
        <table className="min-w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Member
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Position
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Level
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                BV / Team BV
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Earnings
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Medal
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {members.map((member) => (
              <tr key={member.user_id} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4">
                  <div className="flex items-center">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold mr-3
                      ${member.isRootUser ? 'bg-amber-500' : member.isDirect ? 'bg-emerald-500' : 'bg-slate-500'}
                    `}>
                      {member.isRootUser ? <FaCrown className="w-5 h-5" /> : member.name.charAt(0)}
                    </div>
                    <div>
                      <div className="font-medium text-slate-900">{member.name}</div>
                      <div className="text-sm text-slate-500 flex items-center gap-1">
                        <FiMail className="w-3 h-3" />
                        {member.email}
                      </div>
                      {member.phone && (
                        <div className="text-xs text-slate-400 flex items-center gap-1">
                          <FiPhone className="w-3 h-3" />
                          {member.phone}
                        </div>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  {member.position ? (
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      member.position === 'left' 
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : 'bg-amber-100 text-amber-800 border border-amber-300'
                    }`}>
                      {member.position === 'left' ? 'Left Leg' : 'Right Leg'}
                    </span>
                  ) : (
                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-800 border border-slate-300">
                      Root
                    </span>
                  )}
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">L{member.level}</span>
                    {member.isDirect && (
                      <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">
                        Direct
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1 text-sm">
                      <FiTrendingUp className="text-emerald-500 w-4 h-4" />
                      <span className="font-medium">Personal: {member.stats?.personal_bv || 0}</span>
                    </div>
                    <div className="flex items-center gap-1 text-sm">
                      <FiUsers className="text-purple-500 w-4 h-4" />
                      <span className="font-medium">Team: {member.stats?.team_bv || 0}</span>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-1">
                    <FiDollarSign className="text-amber-500 w-4 h-4" />
                    <span className="font-bold text-emerald-700">
                      ₹{member.stats?.total_earnings || 0}
                    </span>
                  </div>
                  {member.stats?.binary_income > 0 && (
                    <div className="text-xs text-slate-500 mt-1">
                      Binary: ₹{member.stats.binary_income}
                    </div>
                  )}
                </td>
                <td className="px-6 py-4">
                  {member.stats?.medal_level !== 'No Medal' ? (
                    <div className="flex items-center gap-2">
                      <FaMedal className={`w-5 h-5 ${
                        member.stats.medal_level === 'Gold' ? 'text-yellow-500' :
                        member.stats.medal_level === 'Silver' ? 'text-gray-400' :
                        member.stats.medal_level === 'Bronze' ? 'text-orange-600' :
                        'text-slate-400'
                      }`} />
                      <span className="font-medium">{member.stats.medal_level}</span>
                    </div>
                  ) : (
                    <span className="text-slate-400 text-sm">No Medal</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}