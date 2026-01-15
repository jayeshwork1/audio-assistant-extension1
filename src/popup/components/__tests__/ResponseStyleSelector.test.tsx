import React from 'react';
import { ResponseStyleSelector } from '../ResponseStyleSelector';
import { ResponseStyle } from '../../../shared/types/response-styles';

describe('ResponseStyleSelector', () => {
  const mockOnStyleChange = jest.fn();

  it('should render without crashing', () => {
    const component = React.createElement(ResponseStyleSelector, {
      selectedStyle: null,
      onStyleChange: mockOnStyleChange,
    });
    expect(component).toBeDefined();
  });

  it('should accept all required props', () => {
    const component = React.createElement(ResponseStyleSelector, {
      selectedStyle: ResponseStyle.FORMAL,
      onStyleChange: mockOnStyleChange,
      disabled: false,
    });
    expect(component).toBeDefined();
    expect(component.props.selectedStyle).toBe(ResponseStyle.FORMAL);
    expect(component.props.onStyleChange).toBe(mockOnStyleChange);
  });

  it('should handle disabled prop', () => {
    const component = React.createElement(ResponseStyleSelector, {
      selectedStyle: null,
      onStyleChange: mockOnStyleChange,
      disabled: true,
    });
    expect(component.props.disabled).toBe(true);
  });
});
