'use client'

import Link from 'next/link'
import { type FormEvent, useId, useState } from 'react'
import { Eye, EyeOff, Key, Mail } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RoktoBondhuBrand } from '@/features/auth/components/rokto-bondhu-brand'

export function LoginForm() {
  const formId = useId()
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
  }

  return (
    <div className='w-full rounded-2xl border border-border/70 bg-card p-6 shadow-[0_10px_40px_-18px_color-mix(in_oklab,var(--foreground)_22%,transparent)] sm:p-9'>
      <div className='mb-6 flex justify-start'>
        <RoktoBondhuBrand />
      </div>

      <div>
        <h1 className='font-heading text-[1.9rem] leading-tight font-bold tracking-[-0.02em] text-foreground sm:text-[2.15rem]'>
          Welcome Back
        </h1>
        <p className='mt-1.5 text-[0.95rem] text-muted-foreground'>
          Sign in to your account to continue
        </p>
      </div>

      <form className='mt-6 space-y-4' onSubmit={handleSubmit} noValidate>
        <div className='space-y-1.5'>
          <Label
            htmlFor={`${formId}-email`}
            className='text-sm font-semibold text-foreground'
          >
            Email Address
          </Label>
          <div className='relative'>
            <Mail
              className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground'
              aria-hidden='true'
            />
            <Input
              id={`${formId}-email`}
              name='email'
              type='email'
              inputMode='email'
              autoComplete='email'
              spellCheck={false}
              placeholder='Enter your email'
              className='h-11 rounded-md pl-9 text-[0.95rem]'
            />
          </div>
        </div>

        <div className='space-y-1.5'>
          <Label
            htmlFor={`${formId}-password`}
            className='text-sm font-semibold text-foreground'
          >
            Password
          </Label>
          <div className='relative'>
            <Key
              className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground'
              aria-hidden='true'
            />
            <Input
              id={`${formId}-password`}
              name='password'
              type={showPassword ? 'text' : 'password'}
              autoComplete='current-password'
              placeholder='Enter your password'
              className='h-11 rounded-md pr-10 pl-9 text-[0.95rem]'
            />
            <button
              type='button'
              onClick={() => setShowPassword((current) => !current)}
              className='absolute top-1/2 right-2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
            >
              {showPassword ? (
                <Eye className='size-4' aria-hidden='true' />
              ) : (
                <EyeOff className='size-4' aria-hidden='true' />
              )}
            </button>
          </div>
        </div>

        <div className='flex flex-wrap items-center justify-between gap-x-3 gap-y-2'>
          <div className='flex items-center gap-2'>
            <Checkbox
              id={`${formId}-remember`}
              checked={rememberMe}
              onCheckedChange={(checked) => setRememberMe(checked)}
            />
            <Label
              htmlFor={`${formId}-remember`}
              className='text-sm font-normal text-muted-foreground'
            >
              Remember me
            </Label>
          </div>

          <Link
            href='/forgot-password'
            className='text-sm font-semibold text-primary underline-offset-4 transition-colors hover:text-primary/80 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
          >
            Forgot Password?
          </Link>
        </div>

        <div className='pt-1'>
          <Button
            type='submit'
            className='h-12 w-full rounded-md text-base font-semibold shadow-none'
          >
            Login
          </Button>

          <p className='mt-5 text-center text-sm text-muted-foreground'>
            Don&apos;t have an account?{' '}
            <Link
              href='/register'
              className='font-semibold text-primary underline-offset-4 transition-colors hover:text-primary/80 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
            >
              Register
            </Link>
          </p>
        </div>
      </form>
    </div>
  )
}
