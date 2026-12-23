import { creerMount } from '../commun/monter.jsx';
import { SuiviAstreintes } from './SuiviAstreintes.jsx';

export const version = __VERSION__;
export const mount = creerMount(SuiviAstreintes);
