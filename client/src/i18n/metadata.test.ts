import { describe, expect, it } from 'vitest'

import { messagesByLocale } from './messages'
import { getAuthPageMetadata, getRootMetadata } from './metadata'

describe('localized metadata', () => {
  it('builds root metadata for English and Bengali', () => {
    const enMetadata = getRootMetadata('en')
    const bnMetadata = getRootMetadata('bn')

    expect(enMetadata).toMatchObject({
      applicationName: 'RoktoBondhu',
      title: {
        default: 'RoktoBondhu',
        template: '%s | RoktoBondhu',
      },
      description: messagesByLocale.en.Metadata.site.description,
    })
    expect(bnMetadata).toMatchObject({
      applicationName: 'RoktoBondhu',
      title: {
        default: 'RoktoBondhu',
        template: '%s | RoktoBondhu',
      },
      description: messagesByLocale.bn.Metadata.site.description,
    })
    expect(bnMetadata.description).not.toBe(enMetadata.description)
  })

  it('localizes login and register page metadata', () => {
    expect(getAuthPageMetadata('en', 'login')).toEqual({
      title: messagesByLocale.en.Metadata.login.title,
      description: messagesByLocale.en.Metadata.login.description,
    })
    expect(getAuthPageMetadata('bn', 'login')).toEqual({
      title: messagesByLocale.bn.Metadata.login.title,
      description: messagesByLocale.bn.Metadata.login.description,
    })
    expect(getAuthPageMetadata('en', 'register')).toEqual({
      title: messagesByLocale.en.Metadata.register.title,
      description: messagesByLocale.en.Metadata.register.description,
    })
    expect(getAuthPageMetadata('bn', 'register')).toEqual({
      title: messagesByLocale.bn.Metadata.register.title,
      description: messagesByLocale.bn.Metadata.register.description,
    })
  })
})
