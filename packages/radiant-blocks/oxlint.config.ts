import baseConfig from '@ecopages/oxlint-config/base';
import { defineConfig } from 'oxlint';

export default defineConfig({ extends: [baseConfig], plugins: ['oxc'] });
