import { llmsTxtFile } from '@ecopages/docs-kit/files';
import { entries } from 'ecopages:content/components';
import { docs } from '@/docs.config';

export default llmsTxtFile(docs, entries);
