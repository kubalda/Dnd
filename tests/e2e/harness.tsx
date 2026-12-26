import { makeFakeRemote } from './fakeRemote';

// Zkušební spuštění Kodexu s náhradním serverem (jen pro vývoj, nesestavuje se do webu).
const role = new URLSearchParams(location.search).get('role') === 'hrac' ? 'hrac' : 'dm';
void import('../../src/boot').then(({ startApp }) => startApp(undefined, makeFakeRemote(role)));
