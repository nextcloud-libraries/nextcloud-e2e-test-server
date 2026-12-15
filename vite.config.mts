/*!
 * SPDX-FileCopyrightText: 2025 Nextcloud GmbH and Nextcloud contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { createLibConfig } from '@nextcloud/vite-config'
import { join } from 'node:path'

// The declaration bundler only supports ES modules, so the CommonJS build runs as a separate pass
const isCommonJS = process.env.LIBRARY_FORMAT === 'cjs'

export default createLibConfig({
	index: join(import.meta.dirname, 'lib/index.ts'),
	commands: join(import.meta.dirname, 'lib/commands/index.ts'),
	selectors: join(import.meta.dirname, 'lib/selectors/index.ts'),
	docker: join(import.meta.dirname, 'lib/docker/index.ts'),
	cypress: join(import.meta.dirname, 'lib/cypress.ts'),
	playwright: join(import.meta.dirname, 'lib/playwright.ts'),
}, {
	libraryFormats: [isCommonJS ? 'cjs' : 'es'],
	DtsPluginOptions: isCommonJS ? false : { vue: false },
	nodeExternalsOptions: {
		// Only used for types, which must not be bundled into the declarations
		include: ['playwright'],
	},
	config: {
		build: {
			emptyOutDir: !isCommonJS,
			rolldownOptions: {
				output: {
					chunkFileNames: `chunks/[name]-[hash].${isCommonJS ? 'cjs' : 'mjs'}`,
				},
			},
		},
	},
})
