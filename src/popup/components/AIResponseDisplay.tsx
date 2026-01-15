import React from 'react';
import { AIResponseResult } from '../../shared/services/ai-response-client';
import { StyledResponse } from '../../shared/services/response-style-service';
import { ProviderIndicator } from './ProviderIndicator';

interface AIResponseDisplayProps {
  response: AIResponseResult | null;
  styledResponse?: StyledResponse | null;
  isLoading?: boolean;
  error?: string | null;
  onClear?: () => void;
  onCopy?: (text: string) => void;
}

/**
 * Component to display AI response with formatting and copy functionality
 */
export const AIResponseDisplay: React.FC<AIResponseDisplayProps> = ({
  response,
  styledResponse,
  isLoading,
  error,
  onClear,
  onCopy,
}) => {
  if (isLoading) {
    return (
      <div className="p-6 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 flex flex-col items-center justify-center space-y-3 animate-pulse">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        <span className="text-gray-600 dark:text-gray-300 font-medium">Generating response...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-800">
        <div className="flex items-start space-x-3">
          <span className="text-red-500 text-xl">⚠️</span>
          <div className="flex-1">
            <h4 className="text-red-800 dark:text-red-300 font-bold text-sm">Generation Failed</h4>
            <p className="text-red-600 dark:text-red-400 text-xs mt-1">{error}</p>
            <button
              onClick={onClear}
              className="mt-3 px-3 py-1.5 bg-red-100 dark:bg-red-800 text-red-700 dark:text-red-200 text-xs font-bold rounded-lg hover:bg-red-200 dark:hover:bg-red-700 transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!response) return null;

  const handleCopy = (text: string) => {
    if (onCopy) {
      onCopy(text);
    } else {
      navigator.clipboard.writeText(text);
    }
  };

  const displayText = styledResponse?.styled || response.text;
  const isStyled = !!styledResponse && styledResponse.styled !== response.text;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden flex flex-col max-h-[400px]">
      <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 flex items-center justify-between">
        <div className="flex flex-col">
          <h3 className="font-bold text-gray-800 dark:text-white text-sm">AI Response</h3>
          <span className="text-[10px] text-gray-500 dark:text-gray-400">
            {new Date(response.timestamp).toLocaleTimeString()}
          </span>
        </div>
        <ProviderIndicator aiProvider={response.providerUsed as any} />
      </div>

      <div className="px-4 py-2 bg-gray-50/50 dark:bg-gray-900/30 border-b border-gray-100 dark:border-gray-700 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-gray-500 dark:text-gray-400">
        <span>Model: <span className="font-medium text-gray-700 dark:text-gray-300">{response.modelUsed}</span></span>
        <span>Time: <span className="font-medium text-gray-700 dark:text-gray-300">{(response.processingTime / 1000).toFixed(1)}s</span></span>
        {response.confidence !== undefined && (
          <span>Confidence: <span className="font-medium text-gray-700 dark:text-gray-300">{(response.confidence * 100).toFixed(0)}%</span></span>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {isStyled ? (
          <div className="space-y-4">
            <div>
              <div className="flex items-center space-x-2 mb-1">
                <span className="text-[10px] uppercase font-bold text-blue-500 tracking-wider">Styled ({styledResponse?.style})</span>
              </div>
              <p className="text-gray-800 dark:text-gray-200 text-sm leading-relaxed whitespace-pre-wrap">
                {styledResponse?.styled}
              </p>
            </div>
            <div className="border-t border-gray-100 dark:border-gray-700 pt-3">
              <div className="flex items-center space-x-2 mb-1">
                <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Original</span>
              </div>
              <p className="text-gray-500 dark:text-gray-400 text-xs leading-relaxed whitespace-pre-wrap">
                {response.text}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-gray-800 dark:text-gray-200 text-sm leading-relaxed whitespace-pre-wrap">
            {response.text}
          </p>
        )}
      </div>

      {styledResponse && (
        <div className="px-4 py-1.5 bg-gray-50/50 dark:bg-gray-900/20 border-t border-gray-100 dark:border-gray-700 flex items-center gap-4 text-[9px] text-gray-400 uppercase font-medium tracking-tight">
          <span>{styledResponse.metadata.wordCount} words</span>
          <span>{styledResponse.metadata.characterCount} chars</span>
          <span>~{styledResponse.metadata.readingTime}s read</span>
        </div>
      )}

      <div className="p-3 bg-gray-50 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
        <div className="flex space-x-2">
          {isStyled ? (
            <>
              <button
                onClick={() => handleCopy(styledResponse!.styled)}
                className="px-3 py-1.5 bg-blue-600 text-white text-xs font-bold rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-1 shadow-sm"
              >
                <span>📋</span>
                <span>Copy Styled</span>
              </button>
              <button
                onClick={() => handleCopy(response.text)}
                className="px-3 py-1.5 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 text-xs font-bold rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors flex items-center space-x-1"
              >
                <span>Copy Original</span>
              </button>
            </>
          ) : (
            <button
              onClick={() => handleCopy(response.text)}
              className="px-3 py-1.5 bg-blue-600 text-white text-xs font-bold rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-1 shadow-sm"
            >
              <span>📋</span>
              <span>Copy Response</span>
            </button>
          )}
        </div>
        <button
          onClick={onClear}
          className="px-3 py-1.5 text-gray-500 dark:text-gray-400 hover:text-red-500 dark:hover:text-red-400 text-xs font-bold transition-colors"
        >
          Clear
        </button>
      </div>
    </div>
  );
};
