/* eslint-disable @typescript-eslint/no-explicit-any */
import { vi } from "vitest";

// vitest 5 constructs mock implementations when they are used with `new`,
// which throws for arrow functions. These helpers wrap implementations in a
// regular function so constructor mocks keep working regardless of style.

/** Creates a vi.fn() mock whose implementation can be used with `new`. */
export function constructible(impl: (...args: any[]) => any) {
    return vi.fn().mockImplementation(function (
        this: unknown,
        ...args: unknown[]
    ) {
        return impl.apply(this, args);
    });
}
