'use client';
import { useRef } from 'react';
import type { ComponentPropsWithRef } from 'react';
import { clampRange, isDisabled } from '@hawiyah/core/internal';
import { GroupLayout, splitDecoration, useFieldControl } from './field.js';
import type { FieldDecoration } from './field.js';
import { cx, ownText, text, useControllable, useRootRef } from './shared.js';
import { useFormReset } from './expanded-shared.js';

export interface RangeSliderProps extends Omit<ComponentPropsWithRef<'fieldset'>, 'onChange' | 'defaultValue'>, FieldDecoration { /** 'sm' makes each row lower. The thumbs and the tracks stay as they are. */ size?: 'sm' | 'md'; value?: readonly [number, number]; defaultValue?: readonly [number, number]; onValueChange?: (value: [number, number]) => void; min?: number; max?: number; step?: number; lowerLabel: string; upperLabel: string; name?: string; lowerName?: string; upperName?: string; form?: string; readOnly?: boolean; formatValue?: (value: number) => string; /** Visible output of both values. In a string `{lower}` and `{upper}` are the values as `formatValue` prints them. */ getRangeLabel?: string | ((lower: number, upper: number) => string) }
const sliderKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'];
export function RangeSlider(all: RangeSliderProps) {
  const [decoration, { size, value, defaultValue, onValueChange, min = 0, max = 100, step, lowerLabel, upperLabel, name, lowerName, upperName, form, formatValue, getRangeLabel, className, ref, ...props }] = splitDecoration(all);
  const [group, assign] = useRootRef(ref); const field = useFieldControl(decoration, { ...props, size }, { element: group, group: true }); const { id, readOnly } = field;
  const first = useRef<HTMLInputElement | null>(null); const initial = defaultValue ?? [min, max] as const; const [stored, setStored] = useControllable<readonly [number, number]>(value, initial, next => onValueChange?.([next[0], next[1]])); const current = clampRange([stored[0], stored[1]], min, max, 'lower');
  useFormReset(first, () => setStored(initial));
  const rangeLabel = ownText('RangeSlider', 'getRangeLabel', getRangeLabel) as ((lower: number | string, upper: number | string) => string) | undefined;
  const printed = (own: number) => typeof getRangeLabel === 'string' ? formatValue?.(own) ?? own : own;
  const thumb = (index: 0 | 1) => {
    const own = current[index]; const which = index ? 'upper' : 'lower';
    // `required` shows the marker only: HTML does not allow it on a range input, which always has a value.
    return <label className="hw-label">{index ? text('RangeSlider', 'upperLabel', upperLabel) : text('RangeSlider', 'lowerLabel', lowerLabel)}<input ref={index ? undefined : first} className="hw-slider" type="range" id={`${id}-${which}`} name={(index ? upperName : lowerName) ?? name} form={form} min={index ? current[0] : min} max={index ? max : current[1]} step={step} value={own} aria-valuetext={formatValue?.(own)} aria-readonly={readOnly || undefined}
      onPointerDown={event => { if (readOnly) event.preventDefault(); }}
      onKeyDown={event => { if (readOnly && sliderKeys.includes(event.key)) event.preventDefault(); }}
      onChange={event => { if (readOnly || isDisabled(event.currentTarget)) { event.currentTarget.value = String(own); return; } const next = event.currentTarget.valueAsNumber; setStored(held => { const [lower, upper] = clampRange([held[0], held[1]], min, max, 'lower'); return index ? clampRange([lower, next], min, max, 'upper') : clampRange([next, upper], min, max, 'lower'); }); }} /></label>;
  };
  return <GroupLayout {...props} field={field} ref={assign} className={cx('hw-field hw-range-slider', className)} data-size={field.size}>
    {thumb(0)}{thumb(1)}
    {rangeLabel && <output className="hw-range-slider-value" htmlFor={`${id}-lower ${id}-upper`}>{rangeLabel(printed(current[0]), printed(current[1]))}</output>}
  </GroupLayout>;
}
