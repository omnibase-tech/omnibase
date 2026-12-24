"use client";
import * as React from "react";
import { useState } from "react";

export interface UserInviteData {
  email: string;
  role: string;
  inviteUrl: string;
}
export interface UserInviteProps {
  /** Roles the invited user can be given */
  roles: string[];
  /** Called with the invite data when the form is submitted. Throwing shows the error message */
  onInvite?: (inviteData: UserInviteData) => void | Promise<void>;
  /** Additional CSS classes */
  className?: string;
}

import Button from "../base/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../base/card";
import Select from "../base/select";

function UserInvite(props: UserInviteProps) {
  const [email, setEmail] = useState(() => "");

  const [selectedRole, setSelectedRole] = useState(() => "");

  const [isSubmitting, setIsSubmitting] = useState(() => false);

  const [error, setError] = useState(() => "");

  const [selectClassName, setSelectClassName] = useState(() => "w-full");

  function isValidEmail(email: string) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  function emailInvalid() {
    return email !== "" && !isValidEmail(email);
  }

  function formValid() {
    return email.trim() !== "" && isValidEmail(email) && selectedRole !== "";
  }

  function roleOptions() {
    if (props.roles.length === 0) {
      return [
        {
          value: "no-roles",
          label: "No roles available",
          disabled: true,
        },
      ];
    }
    return props.roles.map((role) => ({
      value: role,
      label: role,
    }));
  }

  async function handleSubmit(event: any) {
    event.preventDefault();
    setError("");
    if (!formValid()) {
      setError("Please fill in all fields with valid data");
      return;
    }
    setIsSubmitting(true);
    try {
      const inviteData: UserInviteData = {
        email: email.trim(),
        role: selectedRole,
        inviteUrl: "",
      };
      await props.onInvite?.(inviteData);
      setEmail("");
      setSelectedRole("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to send invitation"
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleEmailInput(event: any) {
    setEmail(event.target.value);
  }

  function handleReset() {
    setEmail("");
    setSelectedRole("");
    setError("");
  }

  return (
    <Card className={`w-full max-w-2xl ${props.className || ""}`}>
      <CardHeader>
        <CardTitle>Invite User</CardTitle>
        <CardDescription>
          Send an invitation to a new user to join your organization
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-6"
          data-omnibase=""
          onSubmit={(event) => handleSubmit(event)}
        >
          <div className="space-y-2" data-omnibase="">
            <label className="label" htmlFor="email" data-omnibase="">
              Email Address
            </label>
            <input
              id="email"
              className="input"
              type="email"
              placeholder="colleague@company.com"
              data-omnibase=""
              value={email}
              onInput={(event) => handleEmailInput(event)}
              aria-invalid={emailInvalid()}
            />
            {emailInvalid() ? (
              <p className="text-xs text-destructive" data-omnibase="">
                Please enter a valid email address
              </p>
            ) : null}
          </div>
          <div className="space-y-2" data-omnibase="">
            <label className="label" htmlFor="role" data-omnibase="">
              Role
            </label>
            <Select
              id="role"
              placeholder="Select a role"
              className={selectClassName}
              options={roleOptions()}
              value={selectedRole}
              onChange={(value) => setSelectedRole(value)}
            />
            <p className="text-xs text-muted-foreground" data-omnibase="">
              The role determines what permissions the user will have
            </p>
          </div>
          {error ? (
            <div
              className="p-3 rounded-md bg-destructive/10 border border-destructive/20"
              data-omnibase=""
            >
              <p className="text-sm text-destructive" data-omnibase="">
                {error}
              </p>
            </div>
          ) : null}
          <div className="flex justify-end space-x-2" data-omnibase="">
            <Button
              type="button"
              variant="outline"
              onClick={(event) => handleReset()}
              disabled={isSubmitting}
            >
              Reset
            </Button>
            <Button type="submit" disabled={!formValid() || isSubmitting}>
              {isSubmitting ? <>Sending...</> : <>Send Invitation</>}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export default UserInvite;
