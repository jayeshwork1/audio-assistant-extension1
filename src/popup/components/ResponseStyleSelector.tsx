import React, { useEffect, useState } from 'react';
import { ResponseStyle } from '../../shared/types/response-styles';
import { responseStyleService } from '../../shared/services/response-style-service';

interface ResponseStyleSelectorProps {
  selectedStyle: ResponseStyle | null;
  onStyleChange: (style: ResponseStyle) => void;
  disabled?: boolean;
}

/**
 * UI component for selecting AI response style
 */
export const ResponseStyleSelector: React.FC<ResponseStyleSelectorProps> = ({
  selectedStyle,
  onStyleChange,
  disabled = false,
}) => {
  const [hoveredStyle, setHoveredStyle] = useState<ResponseStyle | null>(null);

  const styles = Object.values(ResponseStyle);

  const getIcon = (style: ResponseStyle) => {
    switch (style) {
      case ResponseStyle.FORMAL: return '👔';
      case ResponseStyle.CASUAL: return '👕';
      case ResponseStyle.TECHNICAL: return '💻';
      case ResponseStyle.ELI5: return '👶';
      case ResponseStyle.FUNNY: return '😂';
      case ResponseStyle.BULLET_POINTS: return '📝';
      default: return '✨';
    }
  };

  const formatStyleName = (style: string) => {
    if (style === ResponseStyle.ELI5) return 'ELI5';
    return style.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  };

  // Load persisted style on mount
  useEffect(() => {
    const loadPersistedStyle = async () => {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        const result = await chrome.storage.local.get(['preferred_response_style']);
        if (result.preferred_response_style && !selectedStyle) {
          onStyleChange(result.preferred_response_style as ResponseStyle);
        }
      }
    };
    loadPersistedStyle();
  }, []);

  const handleStyleSelect = (style: ResponseStyle) => {
    if (disabled) return;
    onStyleChange(style);
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.set({ preferred_response_style: style });
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-1">
        <label className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest">
          Response Style
        </label>
        {selectedStyle && (
          <button
            onClick={() => {
              if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
                chrome.storage.local.remove('preferred_response_style');
              }
              // We don't have a way to set selectedStyle to null via onStyleChange because of the type
              // But we can just leave it as is or allow null in onStyleChange
            }}
            className="text-[10px] text-gray-400 hover:text-blue-500 transition-colors"
          >
            Clear
          </button>
        )}
      </div>
      
      <div className="grid grid-cols-3 gap-2">
        {styles.map((style) => (
          <button
            key={style}
            onClick={() => handleStyleSelect(style)}
            onMouseEnter={() => setHoveredStyle(style)}
            onMouseLeave={() => setHoveredStyle(null)}
            disabled={disabled}
            className={`
              flex flex-col items-center justify-center py-2.5 px-1 rounded-xl border transition-all duration-200
              ${selectedStyle === style 
                ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-500 dark:border-blue-400 shadow-sm' 
                : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-blue-200 dark:hover:border-blue-800'}
              ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:shadow-md'}
            `}
            aria-label={formatStyleName(style)}
            aria-pressed={selectedStyle === style}
          >
            <span className="text-xl mb-1">{getIcon(style)}</span>
            <span className={`text-[10px] font-bold ${selectedStyle === style ? 'text-blue-600 dark:text-blue-400' : 'text-gray-600 dark:text-gray-400'}`}>
              {formatStyleName(style)}
            </span>
          </button>
        ))}
      </div>

      <div className="px-1 min-h-[28px]">
        <p className="text-[10px] text-gray-500 dark:text-gray-400 leading-tight">
          {hoveredStyle 
            ? responseStyleService.getStyleDescription(hoveredStyle) 
            : (selectedStyle 
                ? responseStyleService.getStyleDescription(selectedStyle) 
                : 'Select a style to customize how the AI responds to your transcript.')}
        </p>
      </div>
    </div>
  );
};
