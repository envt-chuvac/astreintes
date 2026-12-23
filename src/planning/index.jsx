import { creerMount } from '../commun/monter.jsx';
import { PlanningAstreintes } from './PlanningAstreintes.jsx';

export const version = __VERSION__;
export const mount = creerMount(PlanningAstreintes);
