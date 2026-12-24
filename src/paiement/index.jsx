import { creerMount } from '../commun/monter.jsx';
import { PaiementAstreintes } from './PaiementAstreintes.jsx';

export const version = __VERSION__;
export const mount = creerMount(PaiementAstreintes);
