package stripe_config

import (
	"sync"

	"api/internal/database/repository"
	"api/internal/services"
	"api/internal/services/stripe_client"
)

type Service struct {
	repo       repository.Querier
	stripe     *stripe_client.Client
	encryption *services.EncryptionService
	validator  *Validator

	identityMu    sync.Mutex
	identityCache *identityCache
}

type Deps struct {
	Repo       repository.Querier
	Stripe     *stripe_client.Client
	Encryption *services.EncryptionService
}

func New(deps Deps) *Service {
	return &Service{
		repo:       deps.Repo,
		stripe:     deps.Stripe,
		encryption: deps.Encryption,
		validator:  NewValidator(),
	}
}

func (s *Service) ParseAndValidate(configData ConfigData) (*StripeConfiguration, error) {
	return s.validator.ParseAndValidateConfig(configData)
}
