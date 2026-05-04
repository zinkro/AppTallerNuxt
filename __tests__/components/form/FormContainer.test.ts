import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import FormContainer from '../../../components/form/FormContainer.vue'

const steps = [
  { title: 'Step 1: Personal Info' },
  { title: 'Step 2: Vehicle Data' },
  { title: 'Step 3: Review' },
]

describe('FormContainer', () => {
  it('renders all step titles', () => {
    const wrapper = mount(FormContainer, {
      props: { steps, isSubmitting: false },
    })
    expect(wrapper.text()).toContain('Step 1: Personal Info')
    expect(wrapper.text()).toContain('Step 2: Vehicle Data')
    expect(wrapper.text()).toContain('Step 3: Review')
  })

  it('shows Next button and advances to next step', async () => {
    const wrapper = mount(FormContainer, {
      props: { steps, isSubmitting: false },
    })
    expect(wrapper.find('[data-testid="step-content-0"]').exists()).toBe(true)
    await wrapper.find('[data-testid="btn-next"]').trigger('click')
    expect(wrapper.find('[data-testid="step-content-1"]').exists()).toBe(true)
  })

  it('shows Back button on non-first step and goes back', async () => {
    const wrapper = mount(FormContainer, {
      props: { steps, isSubmitting: false },
    })
    await wrapper.find('[data-testid="btn-next"]').trigger('click')
    expect(wrapper.find('[data-testid="btn-back"]').exists()).toBe(true)
    await wrapper.find('[data-testid="btn-back"]').trigger('click')
    expect(wrapper.find('[data-testid="step-content-0"]').exists()).toBe(true)
  })

  it('Next button is disabled when canProceed returns false', () => {
    const wrapper = mount(FormContainer, {
      props: { steps, isSubmitting: false, canProceed: () => false },
    })
    expect(wrapper.find('[data-testid="btn-next"]').attributes('disabled')).toBeDefined()
  })

  it('Next button is enabled when canProceed returns true', () => {
    const wrapper = mount(FormContainer, {
      props: { steps, isSubmitting: false, canProceed: () => true },
    })
    expect(wrapper.find('[data-testid="btn-next"]').attributes('disabled')).toBeUndefined()
  })

  it('shows Submit button on last step', async () => {
    const wrapper = mount(FormContainer, {
      props: { steps, isSubmitting: false },
    })
    // Navigate to last step
    await wrapper.find('[data-testid="btn-next"]').trigger('click')
    await wrapper.find('[data-testid="btn-next"]').trigger('click')
    expect(wrapper.find('[data-testid="btn-submit"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="btn-next"]').exists()).toBe(false)
  })

  it('clicking Submit emits submit event', async () => {
    const wrapper = mount(FormContainer, {
      props: { steps, isSubmitting: false },
    })
    await wrapper.find('[data-testid="btn-next"]').trigger('click')
    await wrapper.find('[data-testid="btn-next"]').trigger('click')
    await wrapper.find('[data-testid="btn-submit"]').trigger('click')
    expect(wrapper.emitted('submit')).toBeTruthy()
  })

  it('does not render Back button on first step', () => {
    const wrapper = mount(FormContainer, {
      props: { steps, isSubmitting: false },
    })
    expect(wrapper.find('[data-testid="btn-back"]').exists()).toBe(false)
  })
})
