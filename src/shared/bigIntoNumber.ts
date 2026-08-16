export function serializeMessage<T>(message: T): T {
  return JSON.parse(
    JSON.stringify(message, (_, value) =>
      typeof value === "bigint"
        ? Number(value)
        : value,
    ),
  );
}