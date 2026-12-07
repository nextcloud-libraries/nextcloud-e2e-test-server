/*
 * SPDX-FileCopyrightText: 2026 Nextcloud GmbH and Nextcloud contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { getDockerSocket } from '../lib/docker/client.ts'

const PODMAN_SOCKET = '/run/user/1000/podman/podman.sock'

/**
 * @param paths The sockets that exist
 */
function existing(...paths: string[]) {
	return (path: string) => paths.includes(path)
}

describe('Docker: socket', async () => {
	await test('uses DOCKER_SOCKET if set', () => {
		const env = { DOCKER_SOCKET: '/tmp/custom.sock', XDG_RUNTIME_DIR: '/run/user/1000' }
		assert.equal(getDockerSocket(env, existing(PODMAN_SOCKET)), '/tmp/custom.sock')
	})

	await test('prefers the Docker socket', () => {
		const env = { XDG_RUNTIME_DIR: '/run/user/1000' }
		assert.equal(getDockerSocket(env, existing('/var/run/docker.sock', PODMAN_SOCKET)), '/var/run/docker.sock')
	})

	await test('uses the rootless Podman socket if there is no Docker socket', () => {
		const env = { XDG_RUNTIME_DIR: '/run/user/1000' }
		assert.equal(getDockerSocket(env, existing(PODMAN_SOCKET)), PODMAN_SOCKET)
	})

	await test('falls back to the Docker socket if there is no socket at all', () => {
		assert.equal(getDockerSocket({ XDG_RUNTIME_DIR: '/run/user/1000' }, existing()), '/var/run/docker.sock')
		assert.equal(getDockerSocket({}, existing(PODMAN_SOCKET)), '/var/run/docker.sock')
	})
})
