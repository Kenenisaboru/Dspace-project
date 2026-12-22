import { COMPONENTS as CUSTOM_THEME_EAGER_COMPONENTS } from './custom/eager-theme-components';
// import { COMPONENTS as DSPACE_THEME_EAGER_COMPONENTS } from './dspace/eager-theme-components';

/**
 * This list bundles the eager components from all the enabled themes.
 */
export const EAGER_THEME_COMPONENTS = [
  ...CUSTOM_THEME_EAGER_COMPONENTS,
  // ...DSPACE_THEME_EAGER_COMPONENTS,
];
