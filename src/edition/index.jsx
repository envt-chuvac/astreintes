import { creerMount } from '../commun/monter.jsx';
import { EditionPaiement } from './EditionPaiement.jsx';

export const version = __VERSION__;
export const mount = creerMount(EditionPaiement);
