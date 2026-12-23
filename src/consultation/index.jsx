import { creerMount } from '../commun/monter.jsx';
import { ConsultationAstreintes } from './ConsultationAstreintes.jsx';

export const version = __VERSION__;
export const mount = creerMount(ConsultationAstreintes);
