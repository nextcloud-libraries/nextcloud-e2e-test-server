/*
 * SPDX-FileCopyrightText: 2026 Nextcloud GmbH and Nextcloud contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import * as expect from 'node:assert'
import { after, before, describe, test } from 'node:test'
import { configureNextcloud, docker, getContainer, runExec, runOcc, startNextcloud, stopNextcloud, waitOnNextcloud } from '../lib/docker/index.ts'

describe('Docker: Pre-installation of apps', async () => {
	before(async () => {
		const ip = await startNextcloud('master', false, { forceRecreate: true, exposePort: 8088 })
		await waitOnNextcloud(ip)
		await configureNextcloud(['viewer', 'text', 'forms', 'notifications'])
	})

	after(async () => {
		await stopNextcloud()
		await docker.getVolume('apps_writable').remove()
	})

	await test('Additional apps: apps that are part of the server are not cloned', async () => {
		const container = getContainer()
		// the viewer is a standalone app up to Nextcloud 35, since Nextcloud 36 it is part of the server
		const { stdout } = await runOcc(['app:getpath', 'viewer'], { container })
		expect.equal(stdout.trim(), '/var/www/html/apps/viewer')
		const { exitCode } = await runExec(['test', '-e', 'apps-writable/viewer'], { container, failOnError: false })
		expect.notEqual(exitCode, 0, 'Viewer app should not be cloned')
	})

	await test('Additional apps: Default mapping works', async () => {
		const container = getContainer()
		// notifications follows the server branches, so it is cloned from its default branch for master
		// this must not throw
		await runExec(['file', '-f', 'apps-writable/notifications/appinfo/info.xml'], { container, failOnError: true })
	})

	await test('Additional apps: Mapping "main" branches', async () => {
		const container = getContainer()
		// this must not throw
		await runExec(['file', '-f', 'apps-writable/text/appinfo/info.xml'], { container })
		const { enabled } = await getAppsList()
		expect.equal('text' in enabled, true, 'Text app should be enabled')
	})

	await test('Additional apps: fetching from appstore works', async () => {
		const container = getContainer()
		// this must not throw
		await runExec(['file', '-f', 'apps-writable/forms/appinfo/info.xml'], { container })
		const { enabled } = await getAppsList()
		expect.equal('forms' in enabled, true, 'Forms app should be enabled')
	})

	await test('Additional apps: apps that do not commit their dependencies get them installed', async () => {
		const container = getContainer()
		// this must not throw
		await runExec(['test', '-f', 'apps-writable/notifications/vendor/autoload.php'], { container })
		const { enabled } = await getAppsList()
		expect.equal('notifications' in enabled, true, 'Notifications app should be enabled')
	})
})

async function getAppsList(): Promise<{ enabled: Record<string, string>, disabled: Record<string, string> }> {
	const { stdout } = await runOcc(['app:list', '--output=json'], { failOnError: true })
	return JSON.parse(stdout)
}
