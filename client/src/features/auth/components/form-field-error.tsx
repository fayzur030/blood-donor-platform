interface FormFieldErrorProps {
  id: string
  message?: string
}

export function FormFieldError({ id, message }: FormFieldErrorProps) {
  if (!message) return null

  return (
    <p id={id} className='text-sm text-destructive' role='alert'>
      {message}
    </p>
  )
}
