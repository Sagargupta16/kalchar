import type { NextAuthConfig } from "next-auth";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
	config: undefined as NextAuthConfig | undefined,
	isMaintainer: vi.fn(),
}));
vi.mock("next-auth", () => ({
	default: (config: NextAuthConfig) => {
		mocks.config = config;
		return {};
	},
}));
vi.mock("next-auth/providers/google", () => ({ default: vi.fn() }));
vi.mock("@/lib/maintainers", () => ({ isMaintainer: mocks.isMaintainer }));

import "@/auth";

const signIn = (profile: Record<string, unknown>) =>
	mocks.config?.callbacks?.signIn?.({ user: {}, profile });

beforeEach(() => {
	vi.clearAllMocks();
	mocks.isMaintainer.mockResolvedValue(true);
});

describe("sign-in gate", () => {
	it("admits a maintainer whose email Google has verified", async () => {
		await expect(signIn({ email: "root@example.invalid", email_verified: true })).resolves.toBe(
			true,
		);
	});

	it.each([
		["an unverified email", { email: "root@example.invalid", email_verified: false }],
		["no verification claim", { email: "root@example.invalid" }],
		["no email", { email_verified: true }],
	])("refuses a profile with %s before reading the roster", async (_, profile) => {
		await expect(signIn(profile)).resolves.toBe(false);
		expect(mocks.isMaintainer).not.toHaveBeenCalled();
	});
});
