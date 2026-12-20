import { verifyDatabase, verifyUpstream } from './data-lock.mjs';

const commit = verifyUpstream();
const data = verifyDatabase();
console.log(`Data lock OK: upstream ${commit}`);
console.log(`Content SHA-256: ${data.contentSha256}`);
console.log(`Poems: primary=${data.overview.totalPrimary}, all=${data.overview.totalAll}, authors=${data.overview.totalAuthors}`);
