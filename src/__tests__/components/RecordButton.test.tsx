import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { RecordButton } from '../../components/RecordButton';

describe('RecordButton', () => {
  const mockOnPress = jest.fn();

  beforeEach(() => {
    mockOnPress.mockClear();
  });

  it('renders "Tap to record" when not recording', () => {
    render(<RecordButton isRecording={false} duration={0} onPress={mockOnPress} />);
    expect(screen.getByText('Tap to record')).toBeTruthy();
  });

  it('displays formatted duration when recording', () => {
    render(<RecordButton isRecording={true} duration={65000} onPress={mockOnPress} />);
    expect(screen.getByText('1:05')).toBeTruthy();
  });

  it('shows "Tap to stop" hint when recording', () => {
    render(<RecordButton isRecording={true} duration={3000} onPress={mockOnPress} />);
    expect(screen.getByText('Tap to stop')).toBeTruthy();
  });

  it('does not show "Tap to stop" when not recording', () => {
    render(<RecordButton isRecording={false} duration={0} onPress={mockOnPress} />);
    expect(screen.queryByText('Tap to stop')).toBeNull();
  });

  it('calls onPress when the button is pressed', () => {
    render(<RecordButton isRecording={false} duration={0} onPress={mockOnPress} />);
    fireEvent.press(screen.getByText('●'));
    expect(mockOnPress).toHaveBeenCalledTimes(1);
  });

  it('formats zero duration as 0:00', () => {
    render(<RecordButton isRecording={true} duration={0} onPress={mockOnPress} />);
    expect(screen.getByText('0:00')).toBeTruthy();
  });
});
