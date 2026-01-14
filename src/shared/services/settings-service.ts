import { storage } from '../utils/storage';
import { UserSettings, DEFAULT_SETTINGS } from '../types/settings';
import { logger } from '../utils/logger';

const SETTINGS_KEY = 'user_settings';

export const SettingsService = {
  async loadSettings(): Promise<UserSettings> {
    try {
      const settings = await storage.get<UserSettings>(SETTINGS_KEY);
      const mergedSettings = { ...DEFAULT_SETTINGS, ...settings };
      
      // Migrate old settings to new format
      return this.migrateSettings(mergedSettings);
    } catch (err) {
      logger.error('Failed to load settings', err);
      return DEFAULT_SETTINGS;
    }
  },

  async saveSettings(settings: UserSettings): Promise<void> {
    try {
      // Validate settings before saving
      const validatedSettings = this.validateSettings(settings);
      await storage.set(SETTINGS_KEY, validatedSettings);
      logger.info('Settings saved', { provider: validatedSettings.sttProvider });
    } catch (err) {
      logger.error('Failed to save settings', err);
      throw err;
    }
  },

  async updateSetting<K extends keyof UserSettings>(key: K, value: UserSettings[K]): Promise<void> {
    const settings = await this.loadSettings();
    settings[key] = value;
    await this.saveSettings(settings);
  },

  /**
   * Migrate old settings to new format
   */
  migrateSettings(settings: UserSettings): UserSettings {
    const migrated = { ...settings };

    // Add missing fields with defaults
    if (migrated.sttProviderFallback === undefined) {
      migrated.sttProviderFallback = DEFAULT_SETTINGS.sttProviderFallback;
    }
    if (migrated.sendAudioToBackend === undefined) {
      migrated.sendAudioToBackend = DEFAULT_SETTINGS.sendAudioToBackend;
    }
    if (!migrated.gainSettings) {
      migrated.gainSettings = DEFAULT_SETTINGS.gainSettings;
    }
    if (!migrated.aiModel) {
      migrated.aiModel = undefined;
    }

    logger.info('Settings migrated', { 
      hasGainSettings: !!migrated.gainSettings,
      sttProvider: migrated.sttProvider,
    });

    return migrated;
  },

  /**
   * Validate settings before saving
   */
  validateSettings(settings: UserSettings): UserSettings {
    const validated = { ...settings };

    // Validate gain settings
    if (validated.gainSettings) {
      validated.gainSettings.micGain = Math.max(0, Math.min(1, validated.gainSettings.micGain));
      validated.gainSettings.tabGain = Math.max(0, Math.min(1, validated.gainSettings.tabGain));
    }

    return validated;
  }
};
