import { describe, expect, it } from "vitest";
import { messageLink } from "./messageLink";

describe("admin message recipients", () => {
  it("opens an Irish local mobile number as an international SMS recipient", () => {
    expect(messageLink("089 123 4567")).toBe("sms:+353891234567");
  });
  it("preserves international recipients and strips formatting", () => {
    expect(messageLink("+44 (7700) 900-123")).toBe("sms:+447700900123");
    expect(messageLink("00353 89 123 4567")).toBe("sms:+353891234567");
    expect(messageLink("353891234567")).toBe("sms:+353891234567");
  });
  it("does not create a message action without a usable phone number", () => {
    for (const phone of [null, undefined, "", "Not given", "123", "sms:123456789", "0891234567?body=hello"]) {
      expect(messageLink(phone)).toBeNull();
    }
  });
});