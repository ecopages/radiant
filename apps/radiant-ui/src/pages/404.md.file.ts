import { notFoundTwinFile } from '@ecopages/docs-kit/files';
import { entries } from 'ecopages:content/components';
import { docs } from '@/docs.config';

export default notFoundTwinFile(docs, entries);
