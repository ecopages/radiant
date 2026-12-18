import { searchIndexFile } from '@ecopages/docs-kit/files';
import { entries } from 'ecopages:content/components';
import { docs } from '@/docs.config';

export default searchIndexFile(docs, entries);
