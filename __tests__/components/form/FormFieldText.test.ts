import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import FormFieldText from '../../../components/form/FormFieldText.vue'

describe('FormFieldText', () => {
  it('renders label and placeholder', () => {
    const wrapper = mount(FormFieldText, {
      props: { label: 'Full Name', placeholder: 'Enter name', modelValue: '' },
    })
    expect(wrapper.find('label').text()).toBe('Full Name')
    expect(wrapper.find('input').attributes('placeholder')).toBe('Enter name')
  })

  it('emits update:modelValue when user types', async () => {
    const wrapper = mount(FormFieldText, {
      props: { modelValue: '', label: 'Name' },
    })
    await wrapper.find('input').setValue('John')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['John'])
  })

  it('displays validation error when error prop is set', () => {
    const wrapper = mount(FormFieldText, {
      props: { modelValue: '', label: 'Email', error: 'Invalid email' },
    })
    expect(wrapper.find('.text-error').text()).toBe('Invalid email')
  })

  it('does not show error element when error is absent', () => {
    const wrapper = mount(FormFieldText, {
      props: { modelValue: '', label: 'Email' },
    })
    expect(wrapper.find('.text-error').exists()).toBe(false)
  })

  it('readonly prop disables the input', () => {
    const wrapper = mount(FormFieldText, {
      props: { modelValue: 'test', label: 'Name', readonly: true },
    })
    expect(wrapper.find('input').attributes('readonly')).toBeDefined()
  })

  it('renders correct input type for email', () => {
    const wrapper = mount(FormFieldText, {
      props: { modelValue: '', label: 'Email', type: 'email' },
    })
    expect(wrapper.find('input').attributes('type')).toBe('email')
  })

  it('renders correct input type for number', () => {
    const wrapper = mount(FormFieldText, {
      props: { modelValue: '', label: 'Age', type: 'number' },
    })
    expect(wrapper.find('input').attributes('type')).toBe('number')
  })

  it('displays help text below field', () => {
    const wrapper = mount(FormFieldText, {
      props: { modelValue: '', label: 'Name', help: 'Enter your full name' },
    })
    expect(wrapper.find('.text-caption').text()).toBe('Enter your full name')
  })

  it('does not show help element when help is absent', () => {
    const wrapper = mount(FormFieldText, {
      props: { modelValue: '', label: 'Name' },
    })
    expect(wrapper.find('.text-caption').exists()).toBe(false)
  })
})
