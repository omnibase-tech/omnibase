"use client";
import * as React from "react";
import { useState, useEffect } from "react";

export interface TenantCreatorConfig {
  createOrganizationText?: string;
  joinOrganizationText?: string;
  defaultMode?: "create" | "join";
  createForm?: {
    organizationName?: {
      label?: string;
      placeholder?: string;
      defaultValue?: string;
    };
    billingEmail?: {
      label?: string;
      placeholder?: string;
      defaultValue?: string;
    };
  };
  joinForm?: {
    token?: {
      label?: string;
      placeholder?: string;
      defaultValue?: string;
    };
  };
}
export interface TenantCreatorFormActions {
  createOrganizationAction?: (formData: FormData) => void | Promise<void>;
  joinOrganizationAction?: (formData: FormData) => void | Promise<void>;
}
export interface TenantCreatorProps {
  config?: TenantCreatorConfig;
  formActions?: TenantCreatorFormActions;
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
import Input from "../base/input";
import Label from "../base/label";

function TenantCreator(props: TenantCreatorProps) {
  const [mode, setMode] = useState(() =>
    props.config?.joinForm?.token?.defaultValue
      ? "join"
      : props.config?.defaultMode || "create"
  );

  const [isLoading, setIsLoading] = useState(() => false);

  const [contentClassName, setContentClassName] = useState(() => "space-y-6");

  const [submitClassName, setSubmitClassName] = useState(() => "w-full");

  const [organizationName, setOrganizationName] = useState(
    () => props.config?.createForm?.organizationName?.defaultValue || ""
  );

  const [billingEmail, setBillingEmail] = useState(
    () => props.config?.createForm?.billingEmail?.defaultValue || ""
  );

  const [token, setToken] = useState(
    () => props.config?.joinForm?.token?.defaultValue || ""
  );

  function selectCreate() {
    setMode("create");
  }

  function selectJoin() {
    setMode("join");
  }

  async function handleCreateSubmit(e: any) {
    e.preventDefault();
    if (!props.formActions?.createOrganizationAction) return;
    setIsLoading(true);
    try {
      const formData = new FormData(e.target as HTMLFormElement);
      await props.formActions.createOrganizationAction(formData);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleJoinSubmit(e: any) {
    e.preventDefault();
    if (!props.formActions?.joinOrganizationAction) return;
    setIsLoading(true);
    try {
      const formData = new FormData(e.target as HTMLFormElement);
      await props.formActions.joinOrganizationAction(formData);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const inviteToken = urlParams.get("token");
    if (inviteToken) {
      setToken(inviteToken);
      setMode("join"); // Auto-switch to join mode when invite token is present
    }
  }, []);

  return (
    <Card className={`w-full max-w-md mx-auto ${props.className || ""}`}>
      <CardHeader>
        <CardTitle>Organization Setup</CardTitle>
        <CardDescription>
          Choose how you want to get started with your organization.
        </CardDescription>
      </CardHeader>
      <CardContent className={contentClassName}>
        <div
          className="grid grid-cols-2 rounded-lg bg-muted p-1"
          data-omnibase=""
        >
          <label
            data-omnibase=""
            className={`flex cursor-pointer items-center justify-center rounded-md px-3 py-2 text-sm font-medium transition-all ${
              mode === "create"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            } ${isLoading ? "pointer-events-none opacity-50" : ""}`}
          >
            <input
              type="radio"
              name="mode"
              value="create"
              className="sr-only"
              data-omnibase=""
              checked={mode === "create"}
              onChange={(event) => selectCreate()}
              disabled={isLoading}
            />
            {props.config?.createOrganizationText || "Create Organization"}
          </label>
          <label
            data-omnibase=""
            className={`flex cursor-pointer items-center justify-center rounded-md px-3 py-2 text-sm font-medium transition-all ${
              mode === "join"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            } ${isLoading ? "pointer-events-none opacity-50" : ""}`}
          >
            <input
              type="radio"
              name="mode"
              value="join"
              className="sr-only"
              data-omnibase=""
              checked={mode === "join"}
              onChange={(event) => selectJoin()}
              disabled={isLoading}
            />
            {props.config?.joinOrganizationText || "Join Organization"}
          </label>
        </div>
        {mode === "create" ? (
          <form
            className="space-y-4"
            data-omnibase=""
            onSubmit={(e) => handleCreateSubmit(e)}
          >
            <div className="space-y-2" data-omnibase="">
              <Label htmlFor="organizationName">
                {props.config?.createForm?.organizationName?.label ||
                  "Organization Name"}
              </Label>
              <Input
                id="organizationName"
                name="organizationName"
                type="text"
                placeholder={
                  props.config?.createForm?.organizationName?.placeholder ||
                  "Enter organization name"
                }
                value={organizationName}
                onInput={(e) => setOrganizationName(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>
            <div className="space-y-2" data-omnibase="">
              <Label htmlFor="billingEmail">
                {props.config?.createForm?.billingEmail?.label ||
                  "Billing Email"}
              </Label>
              <Input
                id="billingEmail"
                name="billingEmail"
                type="email"
                placeholder={
                  props.config?.createForm?.billingEmail?.placeholder ||
                  "Enter billing email"
                }
                value={billingEmail}
                onInput={(e) => setBillingEmail(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>
            <Button
              type="submit"
              className={submitClassName}
              disabled={isLoading}
            >
              {isLoading ? <>Creating...</> : <>Create Organization</>}
            </Button>
          </form>
        ) : null}
        {mode === "join" ? (
          <form
            className="space-y-4"
            data-omnibase=""
            onSubmit={(e) => handleJoinSubmit(e)}
          >
            <div className="space-y-2" data-omnibase="">
              <Label htmlFor="token">
                {props.config?.joinForm?.token?.label || "Invitation Token"}
              </Label>
              <Input
                id="token"
                name="token"
                type="text"
                placeholder={
                  props.config?.joinForm?.token?.placeholder ||
                  "Enter invitation token"
                }
                value={token}
                onInput={(e) => setToken(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>
            <Button
              type="submit"
              className={submitClassName}
              disabled={isLoading}
            >
              {isLoading ? <>Joining...</> : <>Join Organization</>}
            </Button>
          </form>
        ) : null}
      </CardContent>
    </Card>
  );
}

export default TenantCreator;
