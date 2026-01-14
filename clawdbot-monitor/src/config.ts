import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { Config } from './types.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Replaces environment variable placeholders in the format ${VAR_NAME}
 * with their corresponding values from process.env
 *
 * @param obj - The object to process
 * @param processEnv - The environment variables object (defaults to process.env)
 * @returns The object with environment variables replaced
 * @throws Error if a required environment variable is missing
 */
function replaceEnvVars(obj: any, processEnv: NodeJS.ProcessEnv = process.env): any {
  if (typeof obj === 'string') {
    // Match ${VAR_NAME} pattern
    const envVarPattern = /\$\{([A-Z_][A-Z0-9_]*)\}/g;
    return obj.replace(envVarPattern, (match, varName) => {
      const value = processEnv[varName];
      if (value === undefined) {
        throw new Error(
          `Missing required environment variable: ${varName} (referenced in config as ${match})`
        );
      }
      return value;
    });
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => replaceEnvVars(item, processEnv));
  }

  if (obj !== null && typeof obj === 'object') {
    const result: any = {};
    for (const [key, value] of Object.entries(obj)) {
      result[key] = replaceEnvVars(value, processEnv);
    }
    return result;
  }

  return obj;
}

/**
 * Validates that all required configuration fields are present
 *
 * @param config - The configuration object to validate
 * @throws Error if required fields are missing
 */
function validateConfig(config: any): void {
  const requiredFields = [
    'telegram.botToken',
    'telegram.allowedUserIds',
    'docker.socketPath',
    'docker.monitorContainers',
    'waha.baseUrl',
    'waha.apiKey',
    'waha.session',
  ];

  for (const field of requiredFields) {
    const [section, ...keys] = field.split('.');
    let value = config[section];

    for (const key of keys) {
      if (value === undefined || value === null) {
        throw new Error(`Missing required configuration field: ${field}`);
      }
      value = value[key];
    }

    if (value === undefined || value === null) {
      throw new Error(`Missing required configuration field: ${field}`);
    }
  }
}

/**
 * Loads and parses the monitor configuration from config/monitor.json
 * Replaces environment variable placeholders in the format ${VAR_NAME}
 * with their corresponding values from process.env
 *
 * @param configPath - Optional path to the config file (defaults to config/monitor.json relative to src/)
 * @returns The parsed and validated Config object
 * @throws Error if the config file is missing, invalid JSON, or missing required fields/env vars
 */
export function loadConfig(configPath?: string): Config {
  const resolvedPath = configPath || path.join(__dirname, '../config/monitor.json');

  if (!fs.existsSync(resolvedPath)) {
    throw new Error(`Configuration file not found: ${resolvedPath}`);
  }

  let rawContent: string;
  try {
    rawContent = fs.readFileSync(resolvedPath, 'utf-8');
  } catch (error) {
    throw new Error(`Failed to read configuration file: ${resolvedPath}. ${String(error)}`);
  }

  let configObj: any;
  try {
    configObj = JSON.parse(rawContent);
  } catch (error) {
    throw new Error(`Configuration file contains invalid JSON: ${resolvedPath}. ${String(error)}`);
  }

  // Replace environment variable placeholders
  const config = replaceEnvVars(configObj);

  // Validate required fields
  validateConfig(config);

  return config as Config;
}
