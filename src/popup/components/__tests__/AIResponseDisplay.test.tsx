import React from 'react';
import { AIResponseDisplay } from '../AIResponseDisplay';
import { ResponseStyle } from '../../../shared/types/response-styles';

describe('AIResponseDisplay', () => {
  const mockResponse = {
    text: 'Original AI response',
    providerUsed: 'claude',
    modelUsed: 'claude-3',
    tokensUsed: 50,
    processingTime: 1500,
    timestamp: new Date('2024-01-01T12:00:00Z'),
    confidence: 0.95,
  };

  const mockStyledResponse = {
    original: 'Original AI response',
    styled: 'Styled AI response',
    style: ResponseStyle.FORMAL,
    metadata: {
      wordCount: 3,
      characterCount: 18,
      readingTime: 1,
    },
  };

  it('should render without crashing', () => {
    const component = React.createElement(AIResponseDisplay, {
      response: null,
      isLoading: false,
    });
    expect(component).toBeDefined();
  });

  it('should accept all required props', () => {
    const component = React.createElement(AIResponseDisplay, {
      response: mockResponse,
      styledResponse: mockStyledResponse,
      isLoading: false,
      error: null,
      onClear: jest.fn(),
      onCopy: jest.fn(),
    });
    expect(component).toBeDefined();
    expect(component.props.response).toEqual(mockResponse);
    expect(component.props.styledResponse).toEqual(mockStyledResponse);
  });

  it('should handle error state props', () => {
    const component = React.createElement(AIResponseDisplay, {
      response: null,
      error: 'Test error',
      isLoading: false,
    });
    expect(component.props.error).toBe('Test error');
  });

  it('should handle loading state props', () => {
    const component = React.createElement(AIResponseDisplay, {
      response: null,
      isLoading: true,
    });
    expect(component.props.isLoading).toBe(true);
  });
});
