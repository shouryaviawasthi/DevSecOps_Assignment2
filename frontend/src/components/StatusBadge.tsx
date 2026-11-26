const STYLE_MAP: Record<string, string> = {
  open: 'bg-[#853bce]/10 text-[#553f83] border-[#853bce]/25',
  in_progress: 'bg-amber-50 text-amber-800 border-amber-200',
  escalated: 'bg-rose-50 text-rose-700 border-rose-200',
  resolved: 'bg-[#42946e]/10 text-[#2e6b4f] border-[#42946e]/30',
  closed: 'bg-[#efeff2] text-[#545260] border-[#dcdce0]',
  delivered: 'bg-[#42946e]/10 text-[#2e6b4f] border-[#42946e]/30',
  shipped: 'bg-[#853bce]/10 text-[#553f83] border-[#853bce]/25',
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  cancelled: 'bg-[#efeff2] text-[#545260] border-[#dcdce0]',
  processed: 'bg-[#42946e]/10 text-[#2e6b4f] border-[#42946e]/30',
  approved: 'bg-[#42946e]/10 text-[#2e6b4f] border-[#42946e]/30',
  pending_review: 'bg-amber-50 text-amber-800 border-amber-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  more_info_requested: 'bg-[#853bce]/10 text-[#553f83] border-[#853bce]/25',
  low: 'bg-[#efeff2] text-[#545260] border-[#dcdce0]',
  medium: 'bg-[#853bce]/10 text-[#553f83] border-[#853bce]/25',
  high: 'bg-orange-50 text-orange-800 border-orange-200',
  urgent: 'bg-rose-50 text-rose-700 border-rose-200',
};

export function StatusBadge({ value }: { value: string }) {
  const classes = STYLE_MAP[value] || 'bg-[#efeff2] text-[#545260] border-[#dcdce0]';
  const label = value.replace(/_/g, ' ');
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-[4px] text-[11px] font-medium tracking-[-0.01em] border capitalize ${classes}`}
    >
      {label}
    </span>
  );
}
