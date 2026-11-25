// @aquila-slice cto_slice_map

import { memo } from 'react';
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import type {
  PolicyPreset,
  SliceNode,
  SliceWorkStatus,
} from '../../aquila-libraries/aquila_schema/index.js';

export interface SliceMapNodeData extends Record<string, unknown> {
  slice: SliceNode;
  isParentAnchor: boolean;
  isFocused: boolean;
  onOpenSliceWork?: (sliceName: string) => void;
}

export type SliceFlowNode = Node<SliceMapNodeData, 'sliceNode'>;

const POLICY_ACCENT_CLASS: Record<PolicyPreset, string> = {
  'fully-automated': 'bg-emerald-500',
  'migration-gated': 'bg-amber-500',
  'plan-gated': 'bg-violet-500',
  locked: 'bg-rose-500',
};

function getSproutToneClass(topStatus: SliceWorkStatus['topStatus']): string {
  switch (topStatus) {
    case 'human-in-the-loop':
      return 'border-amber-300 bg-amber-100 text-amber-800 hover:bg-amber-200';
    case 'in-progress':
      return 'border-sky-300 bg-sky-100 text-sky-800 hover:bg-sky-200';
    case 'queue':
      return 'border-emerald-300 bg-emerald-100 text-emerald-800 hover:bg-emerald-200';
    case 'plan-only':
    default:
      return 'border-violet-300 bg-violet-100 text-violet-800 hover:bg-violet-200';
  }
}

export const SliceMapNode = memo(function SliceMapNode({
  data,
}: NodeProps<SliceFlowNode>) {
  const { slice, isParentAnchor, isFocused, onOpenSliceWork } = data;
  const accentClass =
    POLICY_ACCENT_CLASS[slice.policy.preset] ?? POLICY_ACCENT_CLASS['fully-automated'];
  const childCount = slice.children.length;

  return (
    <div
      data-testid={`slice-node-${slice.slice}`}
      data-parent-anchor={isParentAnchor ? 'true' : 'false'}
      data-focused={isFocused ? 'true' : 'false'}
      data-policy-preset={slice.policy.preset}
      className={[
        'relative flex min-w-[176px] max-w-[240px] items-center justify-between gap-2 overflow-hidden rounded-lg border px-3 py-2.5 shadow-xs transition-shadow select-none',
        isParentAnchor
          ? 'border-dashed border-slate-400 bg-slate-50/95'
          : 'border-slate-200 bg-white hover:shadow-sm',
        isFocused ? 'ring-2 ring-indigo-500 border-indigo-400 shadow-md' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div
        aria-hidden="true"
        className={`absolute inset-y-0 left-0 w-1.5 ${accentClass}`}
      />

      <Handle
        type="target"
        position={Position.Top}
        className="!h-2 !w-2 !border-0 !bg-transparent opacity-0"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-2 !w-2 !border-0 !bg-transparent opacity-0"
      />

      <span className="truncate pl-1.5 text-sm font-medium text-slate-900">
        {slice.slice}
      </span>

      <div className="flex shrink-0 items-center gap-1.5">
        {childCount > 0 && (
          <span
            data-testid={`child-pill-${slice.slice}`}
            className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600"
          >
            +{childCount}
          </span>
        )}

        {slice.workStatus.hasUpcoming && (
          <button
            type="button"
            aria-label={`Open upcoming work for ${slice.slice}`}
            data-testid={`sprout-badge-${slice.slice}`}
            data-work-status={slice.workStatus.topStatus ?? 'plan-only'}
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onOpenSliceWork?.(slice.slice);
            }}
            className={`inline-flex h-5 w-5 items-center justify-center rounded-full border text-xs leading-none transition-colors ${getSproutToneClass(
              slice.workStatus.topStatus,
            )}`}
          >
            <span aria-hidden="true">🌱</span>
          </button>
        )}
      </div>
    </div>
  );
});
