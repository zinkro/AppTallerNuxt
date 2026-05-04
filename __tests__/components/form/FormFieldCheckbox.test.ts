import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import FormFieldCheckbox from '../../../components/form/FormFieldCheckbox.vue'

describe('FormFieldCheckbox', () => {
  it('renders checkbox with label', () => {
    const wrapper = mount(FormFieldCheckbox, {
      props: { modelValue: false, label: 'Accept terms' },
    })
    expect(wrapper.find('input[type="checkbox"]').exists()).toBe(true)
    expect(wrapper.find('label').text()).toBe('Accept terms')
  })

  it('emits update:modelValue true when checked', async () => {
    const wrapper = mount(FormFieldCheckbox, {
      props: { modelValue: false, label: 'Accept' },
    })
    await wrapper.find('input').setValue(true)
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([true])
  })

  it('emits update:modelValue false when unchecked', async () => {
    const wrapper = mount(FormFieldCheckbox, {
      props: { modelValue: true, label: 'Accept' },
    })
    await wrapper.find('input').setValue(false)
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([false])
  })

  it('displays validation error when error prop is set', () => {
    const wrapper = mount(FormFieldCheckbox, {
      props: { modelValue: false, label: 'Accept', error: 'Must accept terms' },
    })
    expect(wrapper.find('.text-error').text()).toBe('Must accept terms')
  })

  it('readonly prop disables the checkbox', () => {
    const wrapper = mount(FormFieldCheckbox, {
      props: { modelValue: false, label: 'Accept', readonly: true },
    })
    expect(wrapper.find('input').attributes('disabled')).toBeDefined()
  })
})
