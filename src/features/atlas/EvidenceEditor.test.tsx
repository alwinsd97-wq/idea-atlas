import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import EvidenceEditor from './EvidenceEditor';

describe('EvidenceEditor', () => {
  it('adds, edits, and removes evidence references', () => {
    const onChange = vi.fn();
    const { rerender } = render(<EvidenceEditor value={[]} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add reference' }));
    expect(onChange).toHaveBeenCalledTimes(1);
    const reference = onChange.mock.calls[0]?.[0]?.[0];
    expect(reference.type).toBe('source');
    rerender(<EvidenceEditor value={[{ ...reference, title: 'A useful paper', url: 'https://example.org' }]} onChange={onChange} />);
    expect(screen.getByDisplayValue('A useful paper')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Remove reference 1' }));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });
});
